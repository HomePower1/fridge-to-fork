import type { ShelfLifeInfo } from '../types';

// Built-in shelf-life database for common ingredients.
//
// Values are deliberately rough, kitchen-friendly estimates:
//  - shelfLifeDays: typical days of good quality from purchase, unopened/whole
//  - spoilageRisk: how quickly quality degrades / safety risk
//  - price: rough USD for a typical purchased unit (a bag, carton, lb, etc.)
//  - weightKg: rough weight of that unit, used to estimate food waste avoided
//  - pantryStable: true for shelf-stable staples that should never look "urgent"
export const SHELF_LIFE_DB: ShelfLifeInfo[] = [
  { name: 'spinach', category: 'Vegetable', shelfLifeDays: 5, spoilageRisk: 'high', price: 2.5, weightKg: 0.15, pantryStable: false },
  { name: 'lettuce', category: 'Vegetable', shelfLifeDays: 7, spoilageRisk: 'high', price: 1.8, weightKg: 0.3, pantryStable: false },
  { name: 'tomato', category: 'Vegetable', shelfLifeDays: 6, spoilageRisk: 'medium', price: 2.0, weightKg: 0.4, pantryStable: false },
  { name: 'avocado', category: 'Fruit', shelfLifeDays: 4, spoilageRisk: 'high', price: 1.5, weightKg: 0.2, pantryStable: false },
  { name: 'banana', category: 'Fruit', shelfLifeDays: 5, spoilageRisk: 'high', price: 1.2, weightKg: 0.5, pantryStable: false },
  { name: 'milk', category: 'Dairy', shelfLifeDays: 7, spoilageRisk: 'medium', price: 3.0, weightKg: 1.0, pantryStable: false },
  { name: 'greek yogurt', category: 'Dairy', shelfLifeDays: 14, spoilageRisk: 'medium', price: 4.5, weightKg: 0.5, pantryStable: false },
  { name: 'eggs', category: 'Protein', shelfLifeDays: 21, spoilageRisk: 'medium', price: 3.5, weightKg: 0.6, pantryStable: false },
  { name: 'chicken breast', category: 'Protein', shelfLifeDays: 2, spoilageRisk: 'high', price: 6.0, weightKg: 0.5, pantryStable: false },
  { name: 'ground beef', category: 'Protein', shelfLifeDays: 2, spoilageRisk: 'high', price: 5.5, weightKg: 0.5, pantryStable: false },
  { name: 'rice', category: 'Grain', shelfLifeDays: 730, spoilageRisk: 'low', price: 2.0, weightKg: 1.0, pantryStable: true },
  { name: 'pasta', category: 'Grain', shelfLifeDays: 730, spoilageRisk: 'low', price: 1.5, weightKg: 0.5, pantryStable: true },
  { name: 'bread', category: 'Bakery', shelfLifeDays: 5, spoilageRisk: 'medium', price: 2.5, weightKg: 0.5, pantryStable: false },
  { name: 'cheese', category: 'Dairy', shelfLifeDays: 21, spoilageRisk: 'low', price: 4.0, weightKg: 0.25, pantryStable: false },
  { name: 'carrots', category: 'Vegetable', shelfLifeDays: 21, spoilageRisk: 'low', price: 1.5, weightKg: 0.5, pantryStable: false },
  { name: 'broccoli', category: 'Vegetable', shelfLifeDays: 7, spoilageRisk: 'medium', price: 2.0, weightKg: 0.4, pantryStable: false },
  { name: 'apples', category: 'Fruit', shelfLifeDays: 30, spoilageRisk: 'low', price: 3.0, weightKg: 0.6, pantryStable: false },
  { name: 'onions', category: 'Vegetable', shelfLifeDays: 60, spoilageRisk: 'low', price: 1.0, weightKg: 0.5, pantryStable: true },
  { name: 'potatoes', category: 'Vegetable', shelfLifeDays: 60, spoilageRisk: 'low', price: 2.5, weightKg: 1.0, pantryStable: true },
  { name: 'canned beans', category: 'Pantry', shelfLifeDays: 730, spoilageRisk: 'low', price: 1.2, weightKg: 0.4, pantryStable: true },
];

const SHELF_LIFE_BY_NAME = new Map<string, ShelfLifeInfo>(
  SHELF_LIFE_DB.map((item) => [item.name, item]),
);

// Normalize a free-text ingredient name to a canonical DB key where possible.
export function normalizeName(raw: string): string {
  return raw.trim().toLowerCase();
}

export function lookupShelfLife(name: string): ShelfLifeInfo | undefined {
  return SHELF_LIFE_BY_NAME.get(normalizeName(name));
}

// Sorted list of known ingredient names, handy for form autocomplete.
export const KNOWN_INGREDIENT_NAMES: string[] = SHELF_LIFE_DB
  .map((item) => item.name)
  .sort((a, b) => a.localeCompare(b));

// Fallback values for ingredients that aren't in the database.
export const DEFAULT_SHELF_LIFE: ShelfLifeInfo = {
  name: 'unknown',
  category: 'Other',
  shelfLifeDays: 7,
  spoilageRisk: 'medium',
  price: 2.0,
  weightKg: 0.3,
  pantryStable: false,
};
