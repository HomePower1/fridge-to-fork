import type {
  Difficulty,
  IngredientInput,
  InventoryItem,
  MealType,
  ParsedReceiptItem,
  Recipe,
  ShelfLifeInfo,
  SpoilageRisk,
} from '../types';
import { lookupShelfLife, normalizeName } from '../data/shelfLife';
import { matchIngredient } from './receipt';
import { round2 } from './number';
import { makeId } from './id';

const DIFFICULTIES: Difficulty[] = ['Easy', 'Medium', 'Hard'];
const MEAL_TYPES: MealType[] = ['Breakfast', 'Lunch', 'Dinner', 'Snack'];
const CLASSIFIABLE_CATEGORIES = ['Vegetable', 'Fruit', 'Dairy', 'Protein', 'Grain', 'Bakery', 'Pantry'];
const SPOILAGE_RISKS: SpoilageRisk[] = ['low', 'medium', 'high'];

interface AiReceiptItem {
  name: string;
  quantity: number;
}

// Whether the server-side AI proxy is configured (key present). Defaults to
// false on any error so the UI degrades gracefully.
export async function getAiStatus(): Promise<boolean> {
  try {
    const res = await fetch('/api/ai/status');
    if (!res.ok) return false;
    const data = (await res.json()) as { enabled?: boolean };
    return Boolean(data.enabled);
  } catch {
    return false;
  }
}

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Could not read the image file.'));
    reader.readAsDataURL(file);
  });
}

// Map raw {name, quantity} items from the model to canonical, reviewable rows,
// merging duplicates.
export function canonicalizeReceiptItems(items: AiReceiptItem[]): ParsedReceiptItem[] {
  const merged = new Map<string, ParsedReceiptItem>();
  for (const item of items) {
    const canonical = matchIngredient(item.name) ?? normalizeName(item.name);
    if (!canonical) continue;
    const quantity = Number.isFinite(item.quantity) && item.quantity > 0 ? Math.round(item.quantity) : 1;
    const existing = merged.get(canonical);
    if (existing) {
      existing.quantity += quantity;
      continue;
    }
    merged.set(canonical, {
      id: makeId(),
      rawLine: item.name,
      name: canonical,
      quantity,
      recognized: Boolean(lookupShelfLife(canonical)),
      include: true,
    });
  }
  return Array.from(merged.values());
}

// Send a receipt photo to the vision model and get reviewable ingredient rows.
export async function extractReceiptImage(file: File): Promise<ParsedReceiptItem[]> {
  const imageDataUrl = await fileToDataUrl(file);
  const res = await fetch('/api/ai/extract-receipt', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ imageDataUrl }),
  });
  if (!res.ok) {
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(data.error ?? `Receipt reading failed (${res.status}).`);
  }
  const data = (await res.json()) as { items?: AiReceiptItem[] };
  return canonicalizeReceiptItems(data.items ?? []);
}

function clampInt(value: unknown, min: number, max: number, fallback: number): number {
  const n = Math.round(Number(value));
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

function clampNum(value: unknown, min: number, max: number, fallback: number): number {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

function asStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((v): v is string => typeof v === 'string' && v.trim().length > 0);
}

// Coerce a loosely-typed model recipe into a valid Recipe the rest of the app
// can rank, display and cook. Returns null if it has no usable ingredients.
export function normalizeAiRecipe(raw: unknown, index: number): Recipe | null {
  const obj = (raw ?? {}) as Record<string, unknown>;
  const name = typeof obj.name === 'string' && obj.name.trim() ? obj.name.trim() : `AI Recipe ${index + 1}`;
  const ingredients = asStringArray(obj.ingredients).map((i) => normalizeName(i));
  if (ingredients.length === 0) return null;

  const difficulty = DIFFICULTIES.includes(obj.difficulty as Difficulty)
    ? (obj.difficulty as Difficulty)
    : 'Easy';
  const mealType = MEAL_TYPES.includes(obj.mealType as MealType)
    ? (obj.mealType as MealType)
    : 'Dinner';

  return {
    id: `ai-${index}-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40)}`,
    name,
    ingredients,
    optionalIngredients: asStringArray(obj.optionalIngredients).map((i) => normalizeName(i)),
    estimatedTimeMinutes: clampInt(obj.estimatedTimeMinutes, 1, 240, 20),
    difficulty,
    mealType,
    healthScore: clampInt(obj.healthScore, 0, 100, 70),
    instructions: asStringArray(obj.instructions),
  };
}

// Ask the model for fresh recipes tailored to the current fridge.
export async function generateRecipes(inventory: InventoryItem[], count = 3): Promise<Recipe[]> {
  const payload = {
    count,
    inventory: inventory.map((item: IngredientInput & { status: string }) => ({
      name: item.name,
      status: item.status,
    })),
  };
  const res = await fetch('/api/ai/generate-recipes', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(data.error ?? `Recipe generation failed (${res.status}).`);
  }
  const data = (await res.json()) as { recipes?: unknown[] };
  return (data.recipes ?? [])
    .map((recipe, index) => normalizeAiRecipe(recipe, index))
    .filter((recipe): recipe is Recipe => recipe !== null);
}

// Validate/clamp a model classification into a ShelfLifeInfo. Returns null when
// the model couldn't place the ingredient (so the caller keeps "Other").
export function normalizeClassification(name: string, raw: unknown): ShelfLifeInfo | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const category = typeof obj.category === 'string' ? obj.category : 'Other';
  if (!CLASSIFIABLE_CATEGORIES.includes(category)) return null;
  const spoilageRisk = SPOILAGE_RISKS.includes(obj.spoilageRisk as SpoilageRisk)
    ? (obj.spoilageRisk as SpoilageRisk)
    : 'medium';
  return {
    name: normalizeName(name),
    category,
    shelfLifeDays: clampInt(obj.shelfLifeDays, 1, 3650, 7),
    spoilageRisk,
    price: round2(clampNum(obj.price, 0.1, 100, 2)),
    weightKg: round2(clampNum(obj.weightKg, 0.01, 50, 0.3)),
    pantryStable: Boolean(obj.pantryStable),
  };
}

// Ask the model to classify an unknown ingredient. Returns null on failure or
// when the model is unsure (caller falls back to "Other").
export async function classifyIngredient(name: string): Promise<ShelfLifeInfo | null> {
  try {
    const res = await fetch('/api/ai/classify-ingredient', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name }),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { classification?: unknown };
    return normalizeClassification(name, data.classification);
  } catch {
    return null;
  }
}
