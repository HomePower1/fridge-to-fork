import type { ParsedReceiptItem } from '../types';
import { lookupShelfLife } from '../data/shelfLife';
import { makeId } from './id';

// Maps common receipt wording / abbreviations / plurals to canonical ingredient
// names from the shelf-life database. Multi-word aliases are matched first.
const ALIASES: Record<string, string> = {
  spinach: 'spinach',
  'baby spinach': 'spinach',
  lettuce: 'lettuce',
  romaine: 'lettuce',
  'romaine lettuce': 'lettuce',
  tomato: 'tomato',
  tomatoes: 'tomato',
  'roma tomato': 'tomato',
  'roma tomatoes': 'tomato',
  avocado: 'avocado',
  avocados: 'avocado',
  'hass avocado': 'avocado',
  banana: 'banana',
  bananas: 'banana',
  milk: 'milk',
  'whole milk': 'milk',
  '2% milk': 'milk',
  'skim milk': 'milk',
  yogurt: 'greek yogurt',
  'greek yogurt': 'greek yogurt',
  'grk yogurt': 'greek yogurt',
  egg: 'eggs',
  eggs: 'eggs',
  'dozen eggs': 'eggs',
  'large eggs': 'eggs',
  chicken: 'chicken breast',
  'chicken breast': 'chicken breast',
  'chicken breasts': 'chicken breast',
  'chkn breast': 'chicken breast',
  'boneless chicken': 'chicken breast',
  'ground beef': 'ground beef',
  beef: 'ground beef',
  'lean ground beef': 'ground beef',
  hamburger: 'ground beef',
  mince: 'ground beef',
  rice: 'rice',
  'white rice': 'rice',
  'jasmine rice': 'rice',
  'basmati rice': 'rice',
  pasta: 'pasta',
  spaghetti: 'pasta',
  penne: 'pasta',
  macaroni: 'pasta',
  noodles: 'pasta',
  bread: 'bread',
  'whole wheat bread': 'bread',
  'sourdough bread': 'bread',
  loaf: 'bread',
  cheese: 'cheese',
  cheddar: 'cheese',
  'cheddar cheese': 'cheese',
  mozzarella: 'cheese',
  'shredded cheese': 'cheese',
  carrot: 'carrots',
  carrots: 'carrots',
  'baby carrots': 'carrots',
  broccoli: 'broccoli',
  'broccoli florets': 'broccoli',
  apple: 'apples',
  apples: 'apples',
  'gala apples': 'apples',
  'fuji apples': 'apples',
  onion: 'onions',
  onions: 'onions',
  'yellow onion': 'onions',
  'red onion': 'onions',
  potato: 'potatoes',
  potatoes: 'potatoes',
  'russet potato': 'potatoes',
  'russet potatoes': 'potatoes',
  beans: 'canned beans',
  'canned beans': 'canned beans',
  'black beans': 'canned beans',
  'kidney beans': 'canned beans',
  'pinto beans': 'canned beans',
  'baked beans': 'canned beans',
};

// Pre-sort aliases so multi-word / longer phrases win over short ones.
const ALIAS_ENTRIES = Object.entries(ALIASES).sort((a, b) => {
  const wordDiff = b[0].split(' ').length - a[0].split(' ').length;
  return wordDiff !== 0 ? wordDiff : b[0].length - a[0].length;
});

function cleanLine(line: string): string {
  return ` ${line
    .toLowerCase()
    .replace(/[^a-z\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()} `;
}

export function matchIngredient(line: string): string | null {
  const cleaned = cleanLine(line);
  for (const [alias, canonical] of ALIAS_ENTRIES) {
    if (cleaned.includes(` ${alias} `)) return canonical;
  }
  return null;
}

export function extractQuantity(line: string): number {
  // Drop monetary amounts (e.g. $3.50 or 3.50) so they aren't read as quantity.
  const withoutPrices = line.replace(/\$?\d+\.\d{2}/g, ' ');
  const patterns = [
    /(?:^|\s)x\s?(\d{1,2})(?=\s|$)/i, // "x2"
    /(?:^|\s)(\d{1,2})\s?x(?=\s|$)/i, // "2x"
    /^\s*(\d{1,2})\s+\D/, // leading count "2 spinach"
    /(?:qty|quantity)\s*:?\s*(\d{1,2})/i,
  ];
  for (const pattern of patterns) {
    const match = withoutPrices.match(pattern);
    if (match) {
      const value = Number(match[1]);
      if (value >= 1 && value <= 99) return value;
    }
  }
  return 1;
}

// Parse raw receipt text into recognized ingredients. Duplicate ingredients are
// merged and their quantities summed.
export function parseReceipt(text: string): ParsedReceiptItem[] {
  const merged = new Map<string, ParsedReceiptItem>();

  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line) continue;
    const canonical = matchIngredient(line);
    if (!canonical) continue;

    const quantity = extractQuantity(line);
    const existing = merged.get(canonical);
    if (existing) {
      existing.quantity += quantity;
      continue;
    }
    merged.set(canonical, {
      id: makeId(),
      rawLine: line,
      name: canonical,
      quantity,
      recognized: Boolean(lookupShelfLife(canonical)),
      include: true,
    });
  }

  return Array.from(merged.values());
}

// A realistic-looking sample receipt for the demo / fallback path.
export const SAMPLE_RECEIPT_TEXT = `FRESH MART #214
123 Market Street
------------------------------
2 SPINACH BABY ORG      $3.50
CHICKEN BREAST 1.2LB    $7.20
GREEK YOGURT VANILLA    $4.50
ROMA TOMATOES x4        $2.80
WHOLE MILK 1 GAL        $3.10
BANANAS                 $1.40
HASS AVOCADO            $1.50
SOURDOUGH BREAD         $2.50
CHEDDAR CHEESE BLOCK    $4.00
PAPER TOWELS 6PK        $8.99
------------------------------
SUBTOTAL               $39.49
THANK YOU FOR SHOPPING`;
