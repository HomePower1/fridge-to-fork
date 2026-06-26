import type { IngredientInput } from '../types';
import { createIngredientInput } from './ingredient';
import { toISODate } from './freshness';

interface DemoSpec {
  name: string;
  daysAgo: number;
  quantity: number;
  unit: string;
  opened?: boolean;
}

// The "Load Demo Fridge" dataset. Tuned so that a few items are urgent
// (chicken breast + bananas land on "Use Today", several more on "Use Soon")
// which makes meal suggestions appear immediately.
const DEMO_SPECS: DemoSpec[] = [
  { name: 'spinach', daysAgo: 4, quantity: 1, unit: 'bag' },
  { name: 'chicken breast', daysAgo: 2, quantity: 2, unit: 'fillets' },
  { name: 'greek yogurt', daysAgo: 5, quantity: 1, unit: 'tub' },
  { name: 'tomato', daysAgo: 3, quantity: 4, unit: '' },
  { name: 'rice', daysAgo: 20, quantity: 1, unit: 'bag' },
  { name: 'eggs', daysAgo: 10, quantity: 12, unit: '' },
  { name: 'avocado', daysAgo: 3, quantity: 2, unit: '' },
  { name: 'milk', daysAgo: 6, quantity: 1, unit: 'carton' },
  { name: 'banana', daysAgo: 5, quantity: 5, unit: '' },
  { name: 'bread', daysAgo: 4, quantity: 1, unit: 'loaf' },
];

function isoDaysAgo(daysAgo: number, now: Date): string {
  const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() - daysAgo);
  return toISODate(date);
}

export function createDemoInventory(now: Date = new Date()): IngredientInput[] {
  return DEMO_SPECS.map((spec) =>
    createIngredientInput({
      name: spec.name,
      quantity: spec.quantity,
      unit: spec.unit,
      purchaseDate: isoDaysAgo(spec.daysAgo, now),
      opened: spec.opened ?? false,
    }),
  );
}
