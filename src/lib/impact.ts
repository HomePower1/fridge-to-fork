import type { ImpactSummary, InventoryItem, RankedRecipe } from '../types';
import { normalizeName } from '../data/shelfLife';
import { round2 } from './number';

function isUrgent(item: InventoryItem): boolean {
  return item.status === 'use-today' || item.status === 'use-soon';
}

// Estimate the waste-reduction impact of the recommended recipes.
//
// "Rescuable" ingredients are urgent (use-today / use-soon), still good (not
// expired), and required by at least one recommended recipe — i.e. items the
// app is actively helping the user cook before they spoil. Dollars saved and
// food waste avoided are summed from those items' price/weight estimates.
export function computeImpact(
  inventory: InventoryItem[],
  rankedRecipes: RankedRecipe[],
): ImpactSummary {
  const totalIngredients = inventory.length;
  const urgentIngredients = inventory.filter(isUrgent).length;

  const rescuedNames = new Set<string>();
  for (const ranked of rankedRecipes) {
    for (const name of ranked.rescuedIngredients) {
      rescuedNames.add(normalizeName(name));
    }
  }

  const rescuableItems = inventory.filter(
    (item) => isUrgent(item) && !item.expired && rescuedNames.has(normalizeName(item.name)),
  );

  const dollarsSaved = rescuableItems.reduce((sum, item) => sum + item.price, 0);
  const wasteAvoidedKg = rescuableItems.reduce((sum, item) => sum + item.weightKg, 0);

  return {
    totalIngredients,
    urgentIngredients,
    rescuableIngredients: rescuableItems.length,
    dollarsSaved: round2(dollarsSaved),
    wasteAvoidedKg: round2(wasteAvoidedKg),
  };
}
