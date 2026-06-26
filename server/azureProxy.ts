import type { Plugin } from 'vite';
import type { IncomingMessage, ServerResponse } from 'node:http';

export interface AzureConfig {
  url?: string;
  model?: string;
  key?: string;
}

interface ReceiptItem {
  name: string;
  quantity: number;
}

const CANONICAL_NAMES =
  'spinach, lettuce, tomato, avocado, banana, milk, greek yogurt, eggs, chicken breast, ' +
  'ground beef, rice, pasta, bread, cheese, carrots, broccoli, apples, onions, potatoes, canned beans';

const RECEIPT_PROMPT =
  'You are a grocery-receipt parser. Read the receipt in the image and list the food/grocery ' +
  'items only. Return ONLY minified JSON of the form {"items":[{"name":"chicken breast","quantity":1}]}. ' +
  'Use short lowercase ingredient names. Prefer these canonical names when they apply: ' +
  `${CANONICAL_NAMES}. ` +
  'Ignore the store name, address, dates, prices, totals, tax, loyalty lines and non-food items ' +
  '(e.g. paper towels). If a quantity is unclear, use 1.';

function send(res: ServerResponse, status: number, payload: unknown): void {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify(payload));
}

function readJsonBody(req: IncomingMessage): Promise<Record<string, unknown>> {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', (chunk) => {
      data += chunk;
      if (data.length > 25_000_000) {
        reject(new Error('payload too large'));
        req.destroy();
      }
    });
    req.on('end', () => {
      try {
        resolve(data ? (JSON.parse(data) as Record<string, unknown>) : {});
      } catch {
        reject(new Error('invalid JSON body'));
      }
    });
    req.on('error', reject);
  });
}

// Pull the assistant text out of an Azure Responses API payload.
function extractOutputText(raw: string): string {
  const data = JSON.parse(raw) as {
    output_text?: string;
    output?: Array<{ content?: Array<{ type?: string; text?: string }> }>;
  };
  if (typeof data.output_text === 'string' && data.output_text) return data.output_text;

  const typed: string[] = [];
  const any: string[] = [];
  for (const item of data.output ?? []) {
    for (const content of item.content ?? []) {
      if (typeof content.text !== 'string') continue;
      any.push(content.text);
      if (content.type === 'output_text') typed.push(content.text);
    }
  }
  return (typed.length ? typed : any).join('');
}

// Tolerantly parse a JSON object/array that may be wrapped in prose or fences.
function parseJsonLoose<T>(text: string): T {
  const cleaned = text.replace(/```json/gi, '').replace(/```/g, '').trim();
  try {
    return JSON.parse(cleaned) as T;
  } catch {
    const match = cleaned.match(/[[{][\s\S]*[\]}]/);
    if (match) return JSON.parse(match[0]) as T;
    throw new Error('no JSON found in model output');
  }
}

async function callAzure(cfg: Required<AzureConfig>, input: unknown, maxOutputTokens: number): Promise<string> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 60_000);
  try {
    const res = await fetch(cfg.url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${cfg.key}` },
      body: JSON.stringify({ model: cfg.model, input, max_output_tokens: maxOutputTokens }),
      signal: controller.signal,
    });
    const raw = await res.text();
    if (!res.ok) throw new Error(`Azure ${res.status}: ${raw.slice(0, 300)}`);
    return extractOutputText(raw);
  } finally {
    clearTimeout(timeout);
  }
}

function normalizeItems(items: unknown): ReceiptItem[] {
  if (!Array.isArray(items)) return [];
  return items
    .map((item) => {
      const obj = (item ?? {}) as Record<string, unknown>;
      const name = typeof obj.name === 'string' ? obj.name.trim().toLowerCase() : '';
      const qty = Number(obj.quantity);
      return { name, quantity: Number.isFinite(qty) && qty > 0 ? Math.round(qty) : 1 };
    })
    .filter((item) => item.name.length > 0);
}

// Vite dev-server plugin that proxies AI calls so the API key never reaches the
// browser. All endpoints live under /api/ai/*.
export function azureProxy(rawCfg: AzureConfig): Plugin {
  const enabled = Boolean(rawCfg.url && rawCfg.model && rawCfg.key);
  const cfg = rawCfg as Required<AzureConfig>;

  return {
    name: 'fridge-azure-ai-proxy',
    configureServer(server) {
      server.middlewares.use('/api/ai/status', (_req, res) => {
        send(res, 200, { enabled });
      });

      server.middlewares.use('/api/ai/extract-receipt', (req, res) => {
        if (req.method !== 'POST') return send(res, 405, { error: 'method not allowed' });
        if (!enabled) return send(res, 503, { error: 'AI is not configured' });
        void (async () => {
          try {
            const body = await readJsonBody(req);
            const imageDataUrl = body.imageDataUrl;
            if (typeof imageDataUrl !== 'string' || !imageDataUrl.startsWith('data:image')) {
              return send(res, 400, { error: 'imageDataUrl (data URL) required' });
            }
            const input = [
              {
                role: 'user',
                content: [
                  { type: 'input_text', text: RECEIPT_PROMPT },
                  { type: 'input_image', image_url: imageDataUrl },
                ],
              },
            ];
            const text = await callAzure(cfg, input, 3000);
            const parsed = parseJsonLoose<{ items?: unknown }>(text);
            send(res, 200, { items: normalizeItems(parsed.items) });
          } catch (error) {
            send(res, 502, { error: error instanceof Error ? error.message : 'AI request failed' });
          }
        })();
      });

      server.middlewares.use('/api/ai/generate-recipes', (req, res) => {
        if (req.method !== 'POST') return send(res, 405, { error: 'method not allowed' });
        if (!enabled) return send(res, 503, { error: 'AI is not configured' });
        void (async () => {
          try {
            const body = await readJsonBody(req);
            const inventory = Array.isArray(body.inventory) ? body.inventory : [];
            const count = typeof body.count === 'number' ? body.count : 3;
            if (inventory.length === 0) return send(res, 400, { error: 'inventory required' });

            const lines = inventory
              .map((entry) => {
                const obj = (entry ?? {}) as Record<string, unknown>;
                const name = String(obj.name ?? '').toLowerCase();
                const status = String(obj.status ?? 'fresh');
                return name ? `- ${name} (${status})` : '';
              })
              .filter(Boolean)
              .join('\n');

            const prompt =
              'You are a zero-waste home chef. Given this fridge inventory with freshness ' +
              'status, invent ' +
              `${count} realistic recipes that PRIORITIZE ingredients marked "use-today" then ` +
              '"use-soon" so nothing is wasted. Return ONLY minified JSON: ' +
              '{"recipes":[{"name":string,"ingredients":string[],"optionalIngredients":string[],' +
              '"estimatedTimeMinutes":integer,"difficulty":"Easy"|"Medium"|"Hard",' +
              '"mealType":"Breakfast"|"Lunch"|"Dinner"|"Snack","healthScore":integer,' +
              '"instructions":string[]}]}. Use lowercase ingredient names matching the inventory ' +
              'where possible. Every recipe must use at least one inventory ingredient. Keep ' +
              `instructions to 3-5 short steps.\n\nInventory:\n${lines}`;

            const text = await callAzure(cfg, prompt, 4000);
            const parsed = parseJsonLoose<{ recipes?: unknown }>(text);
            send(res, 200, { recipes: Array.isArray(parsed.recipes) ? parsed.recipes : [] });
          } catch (error) {
            send(res, 502, { error: error instanceof Error ? error.message : 'AI request failed' });
          }
        })();
      });

      server.middlewares.use('/api/ai/classify-ingredient', (req, res) => {
        if (req.method !== 'POST') return send(res, 405, { error: 'method not allowed' });
        if (!enabled) return send(res, 503, { error: 'AI is not configured' });
        void (async () => {
          try {
            const body = await readJsonBody(req);
            const name = typeof body.name === 'string' ? body.name.trim() : '';
            if (!name) return send(res, 400, { error: 'name required' });

            const prompt =
              `Classify the grocery ingredient "${name}". Return ONLY minified JSON: ` +
              '{"category":one of ["Vegetable","Fruit","Dairy","Protein","Grain","Bakery","Pantry","Other"],' +
              '"shelfLifeDays":integer,"spoilageRisk":"low"|"medium"|"high","price":number,' +
              '"weightKg":number,"pantryStable":boolean}. shelfLifeDays = typical days of good ' +
              'quality from purchase when whole/unopened; price in USD for a typical unit; ' +
              'weightKg = typical weight of that unit; pantryStable = true for shelf-stable ' +
              `staples. If "${name}" is not a real food/grocery ingredient, return {"category":"Other"}.`;

            const text = await callAzure(cfg, prompt, 600);
            send(res, 200, { classification: parseJsonLoose<unknown>(text) });
          } catch (error) {
            send(res, 502, { error: error instanceof Error ? error.message : 'AI request failed' });
          }
        })();
      });
    },
  };
}
