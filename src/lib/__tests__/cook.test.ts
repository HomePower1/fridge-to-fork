import { describe, expect, it } from 'vitest';
import type { IngredientInput, InventoryItem } from '../../types';
import { buildInventoryItem } from '../freshness';
import { lookupShelfLife } from '../../data/shelfLife';
import { rankRecipes } from '../recommend';
import {
  applyConsumption,
  defaultConsumption,
  resolveCookableItems,
  summarizeCook,
  summarizeCookLog,
} from '../cook';

const NOW = new Date(2026, 5, 25);

function isoDaysAgo(days: number): string {
  const d = new Date(2026, 5, 25 - days);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function makeInput(overrides: Partial<IngredientInput>): IngredientInput {
  return {
    id: 'x',
    name: 'spinach',
    category: 'Vegetable',
    quantity: 1,
    unit: '',
    purchaseDate: isoDaysAgo(0),
    opened: false,
    shelfLifeDays: 5,
    spoilageRisk: 'high',
    price: 2.5,
    weightKg: 0.15,
    pantryStable: false,
    ...overrides,
  };
}

function dbItem(name: string, daysAgo: number, quantity = 1): InventoryItem {
  const info = lookupShelfLife(name);
  if (!info) throw new Error(`unknown ingredient: ${name}`);
  return buildInventoryItem(
    makeInput({
      id: name,
      name,
      category: info.category,
      quantity,
      shelfLifeDays: info.shelfLifeDays,
      spoilageRisk: info.spoilageRisk,
      price: info.price,
      weightKg: info.weightKg,
      pantryStable: info.pantryStable,
      purchaseDate: isoDaysAgo(daysAgo),
    }),
    NOW,
  );
}

describe('applyConsumption', () => {
  it('decrements quantities and removes items that reach zero', () => {
    const items: IngredientInput[] = [
      makeInput({ id: 'a', quantity: 2 }),
      makeInput({ id: 'b', quantity: 1 }),
      makeInput({ id: 'c', quantity: 5 }),
    ];
    const result = applyConsumption(items, { a: 1, b: 1, c: 0 });

    expect(result).toHaveLength(2);
    expect(result.find((i) => i.id === 'a')?.quantity).toBe(1);
    expect(result.find((i) => i.id === 'b')).toBeUndefined();
    expect(result.find((i) => i.id === 'c')?.quantity).toBe(5);
  });

  it('removes an item when consumption meets or exceeds its quantity', () => {
    const items: IngredientInput[] = [makeInput({ id: 'a', quantity: 2 })];
    expect(applyConsumption(items, { a: 2 })).toHaveLength(0);
    expect(applyConsumption(items, { a: 9 })).toHaveLength(0);
  });
});

describe('resolveCookableItems + summarizeCook', () => {
  const inventory: InventoryItem[] = [
    dbItem('chicken breast', 2, 2), // use-today, qty 2
    dbItem('spinach', 4), // use-soon
    dbItem('rice', 20), // pantry-stable
  ];
  const ranked = rankRecipes(inventory).find((r) => r.recipe.id === 'chicken-spinach-rice-bowl')!;

  it('resolves the inventory items a recipe would consume', () => {
    const cookables = resolveCookableItems(ranked, inventory);
    const names = cookables.map((c) => c.item.name).sort();
    expect(names).toEqual(['chicken breast', 'rice', 'spinach']);
    expect(cookables.every((c) => c.defaultAmount === 1)).toBe(true);
  });

  it('flags urgent (rescued) items but not pantry staples', () => {
    const cookables = resolveCookableItems(ranked, inventory);
    const chicken = cookables.find((c) => c.item.name === 'chicken breast');
    const rice = cookables.find((c) => c.item.name === 'rice');
    expect(chicken?.rescued).toBe(true);
    expect(rice?.rescued).toBe(false);
  });

  it('sums rescued value for the default consumption', () => {
    const cookables = resolveCookableItems(ranked, inventory);
    const summary = summarizeCook(ranked, cookables, defaultConsumption(cookables));
    expect(summary.itemsConsumed).toBe(3);
    expect(summary.dollarsRescued).toBeCloseTo(8.5, 2); // chicken 6 + spinach 2.5
    expect(summary.wasteRescuedKg).toBeCloseTo(0.65, 2);
    expect(summary.recipeName).toBe('Chicken Spinach Rice Bowl');
  });
});

describe('summarizeCookLog', () => {
  it('aggregates totals across cooked meals', () => {
    const totals = summarizeCookLog([
      {
        id: '1',
        recipeId: 'a',
        recipeName: 'A',
        cookedAt: '2026-06-25T10:00:00.000Z',
        itemsConsumed: 3,
        dollarsRescued: 8.5,
        wasteRescuedKg: 0.65,
      },
      {
        id: '2',
        recipeId: 'b',
        recipeName: 'B',
        cookedAt: '2026-06-25T12:00:00.000Z',
        itemsConsumed: 2,
        dollarsRescued: 1.5,
        wasteRescuedKg: 0.35,
      },
    ]);
    expect(totals.mealsCooked).toBe(2);
    expect(totals.itemsRescued).toBe(5);
    expect(totals.dollarsRescued).toBeCloseTo(10, 2);
    expect(totals.wasteRescuedKg).toBeCloseTo(1, 2);
  });

  it('returns zeros for an empty log', () => {
    expect(summarizeCookLog([])).toEqual({
      mealsCooked: 0,
      itemsRescued: 0,
      dollarsRescued: 0,
      wasteRescuedKg: 0,
    });
  });
});
