import { describe, expect, it } from 'vitest';
import type { InventoryItem } from '../../types';
import { buildInventoryItem } from '../freshness';
import { lookupShelfLife } from '../../data/shelfLife';
import { rankRecipes } from '../recommend';

const NOW = new Date(2026, 5, 25);

function isoDaysAgo(days: number): string {
  const d = new Date(2026, 5, 25 - days);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

// Build a realistic inventory item from the shelf-life DB, overriding only the
// purchase timing so we control its urgency.
function dbItem(name: string, daysAgo: number, opened = false): InventoryItem {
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
      opened,
      shelfLifeDays: info.shelfLifeDays,
      spoilageRisk: info.spoilageRisk,
      price: info.price,
      weightKg: info.weightKg,
      pantryStable: info.pantryStable,
    },
    NOW,
  );
}

describe('rankRecipes', () => {
  // chicken breast => use-today, spinach => use-soon, rice => pantry-stable
  const inventory: InventoryItem[] = [
    dbItem('chicken breast', 2),
    dbItem('spinach', 4),
    dbItem('rice', 20),
  ];

  it('ranks the recipe that uses the most urgent ingredients first', () => {
    const ranked = rankRecipes(inventory);
    expect(ranked[0].recipe.id).toBe('chicken-spinach-rice-bowl');
    expect(ranked[0].missingIngredients).toHaveLength(0);
  });

  it('reports which urgent ingredients a recipe rescues (excluding pantry staples)', () => {
    const top = rankRecipes(inventory)[0];
    expect(top.rescuedIngredients).toContain('chicken breast');
    expect(top.rescuedIngredients).toContain('spinach');
    expect(top.rescuedIngredients).not.toContain('rice');
  });

  it('computes missing ingredients for partial matches', () => {
    const bake = rankRecipes(inventory).find((r) => r.recipe.id === 'chicken-pasta-bake');
    expect(bake).toBeDefined();
    expect(bake?.usedIngredients).toEqual(['chicken breast']);
    expect(bake?.missingIngredients).toEqual(['pasta', 'cheese']);
  });

  it('excludes recipes that use none of the available ingredients', () => {
    const ranked = rankRecipes(inventory);
    expect(ranked.every((r) => r.usedIngredients.length > 0)).toBe(true);
    // Needs greek yogurt + banana, neither of which is in the inventory.
    expect(ranked.find((r) => r.recipe.id === 'greek-yogurt-banana-bowl')).toBeUndefined();
  });

  it('prefers a complete urgent recipe over one needing more shopping', () => {
    const ranked = rankRecipes(inventory);
    const bowlIndex = ranked.findIndex((r) => r.recipe.id === 'chicken-spinach-rice-bowl');
    const bakeIndex = ranked.findIndex((r) => r.recipe.id === 'chicken-pasta-bake');
    expect(bowlIndex).toBeGreaterThanOrEqual(0);
    expect(bakeIndex).toBeGreaterThan(bowlIndex);
  });

  it('treats expired ingredients with caution rather than as rescued', () => {
    // chicken bought 5 days ago with a 2-day shelf life is expired.
    const expiredInventory: InventoryItem[] = [
      dbItem('chicken breast', 5),
      dbItem('spinach', 4),
      dbItem('rice', 20),
    ];
    const top = rankRecipes(expiredInventory).find(
      (r) => r.recipe.id === 'chicken-spinach-rice-bowl',
    );
    expect(top?.expiredUsed).toContain('chicken breast');
    expect(top?.rescuedIngredients).not.toContain('chicken breast');
    expect(top?.rescuedIngredients).toContain('spinach');
  });

  it('returns an empty list when there is no inventory', () => {
    expect(rankRecipes([])).toEqual([]);
  });
});
