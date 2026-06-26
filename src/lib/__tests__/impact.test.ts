import { describe, expect, it } from 'vitest';
import type { InventoryItem } from '../../types';
import { buildInventoryItem } from '../freshness';
import { lookupShelfLife } from '../../data/shelfLife';
import { rankRecipes } from '../recommend';
import { computeImpact } from '../impact';

const NOW = new Date(2026, 5, 25);

function isoDaysAgo(days: number): string {
  const d = new Date(2026, 5, 25 - days);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function dbItem(name: string, daysAgo: number): InventoryItem {
  const info = lookupShelfLife(name);
  if (!info) throw new Error(`unknown test ingredient: ${name}`);
  return buildInventoryItem(
    {
      id: name,
      name,
      category: info.category,
      quantity: 1,
      unit: '',
      purchaseDate: isoDaysAgo(daysAgo),
      opened: false,
      shelfLifeDays: info.shelfLifeDays,
      spoilageRisk: info.spoilageRisk,
      price: info.price,
      weightKg: info.weightKg,
      pantryStable: info.pantryStable,
    },
    NOW,
  );
}

describe('computeImpact', () => {
  // chicken => use-today ($6 / 0.5kg), spinach => use-soon ($2.5 / 0.15kg),
  // rice => pantry-stable (not urgent, not counted).
  const inventory: InventoryItem[] = [
    dbItem('chicken breast', 2),
    dbItem('spinach', 4),
    dbItem('rice', 20),
  ];

  it('counts total and urgent ingredients', () => {
    const impact = computeImpact(inventory, rankRecipes(inventory));
    expect(impact.totalIngredients).toBe(3);
    expect(impact.urgentIngredients).toBe(2);
  });

  it('sums price and weight of ingredients rescued by recommended recipes', () => {
    const impact = computeImpact(inventory, rankRecipes(inventory));
    expect(impact.rescuableIngredients).toBe(2);
    expect(impact.dollarsSaved).toBeCloseTo(8.5, 2); // 6.0 + 2.5
    expect(impact.wasteAvoidedKg).toBeCloseTo(0.65, 2); // 0.5 + 0.15
  });

  it('does not count pantry-stable or expired items as rescued savings', () => {
    // Expired chicken should not contribute to dollars saved.
    const expiredInventory: InventoryItem[] = [
      dbItem('chicken breast', 10), // expired (10 days, 2-day shelf life)
      dbItem('spinach', 4),
      dbItem('rice', 20),
    ];
    const impact = computeImpact(expiredInventory, rankRecipes(expiredInventory));
    // Only spinach is rescuable.
    expect(impact.rescuableIngredients).toBe(1);
    expect(impact.dollarsSaved).toBeCloseTo(2.5, 2);
    expect(impact.wasteAvoidedKg).toBeCloseTo(0.15, 2);
  });

  it('reports zero savings for an empty fridge', () => {
    const impact = computeImpact([], rankRecipes([]));
    expect(impact).toEqual({
      totalIngredients: 0,
      urgentIngredients: 0,
      rescuableIngredients: 0,
      dollarsSaved: 0,
      wasteAvoidedKg: 0,
    });
  });
});
