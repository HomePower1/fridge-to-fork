import type { CookLogEntry, IngredientInput, InventoryItem, RankedRecipe } from '../types';
import { normalizeName } from '../data/shelfLife';
import { buildInventoryMap } from './recommend';
import { round2 } from './number';

// Map of inventory item id -> number of units to consume.
export type Consumption = Record<string, number>;

export interface CookableItem {
  item: InventoryItem;
  ingredient: string; // the recipe ingredient this item satisfies
  optional: boolean;
  rescued: boolean; // urgent & still good -> counts toward savings
  expired: boolean;
  defaultAmount: number;
}

// Decrement quantities for the consumed items, dropping any that reach zero.
export function applyConsumption(
  items: IngredientInput[],
  consumption: Consumption,
): IngredientInput[] {
  const result: IngredientInput[] = [];
  for (const item of items) {
    const consume = consumption[item.id] ?? 0;
    if (consume <= 0) {
      result.push(item);
      continue;
    }
    const remaining = item.quantity - consume;
    if (remaining > 0) {
      result.push({ ...item, quantity: remaining });
    }
    // remaining <= 0 -> fully used up, so it leaves the fridge
  }
  return result;
}

// Resolve the inventory items a recipe would consume (required first, then any
// optional ingredients the user happens to have), with a sensible default of
// one unit each.
export function resolveCookableItems(
  ranked: RankedRecipe,
  inventory: InventoryItem[],
): CookableItem[] {
  const map = buildInventoryMap(inventory);
  const result: CookableItem[] = [];
  const seen = new Set<string>();

  const add = (ingredient: string, optional: boolean) => {
    const item = map.get(normalizeName(ingredient));
    if (!item || seen.has(item.id)) return;
    seen.add(item.id);
    result.push({
      item,
      ingredient,
      optional,
      rescued: ranked.rescuedIngredients.includes(ingredient),
      expired: ranked.expiredUsed.includes(ingredient),
      defaultAmount: Math.min(1, item.quantity),
    });
  };

  for (const ingredient of ranked.usedIngredients) add(ingredient, false);
  for (const ingredient of ranked.optionalUsed) add(ingredient, true);
  return result;
}

export function defaultConsumption(cookables: CookableItem[]): Consumption {
  const consumption: Consumption = {};
  for (const cookable of cookables) {
    consumption[cookable.item.id] = cookable.defaultAmount;
  }
  return consumption;
}

// Summarize a cook action: how many items were used and the value of the urgent
// ingredients rescued from the bin.
export function summarizeCook(
  ranked: RankedRecipe,
  cookables: CookableItem[],
  consumption: Consumption,
): Omit<CookLogEntry, 'id' | 'cookedAt'> {
  let itemsConsumed = 0;
  let dollarsRescued = 0;
  let wasteRescuedKg = 0;

  for (const cookable of cookables) {
    const amount = consumption[cookable.item.id] ?? 0;
    if (amount <= 0) continue;
    itemsConsumed += 1;
    if (cookable.rescued) {
      dollarsRescued += cookable.item.price;
      wasteRescuedKg += cookable.item.weightKg;
    }
  }

  return {
    recipeId: ranked.recipe.id,
    recipeName: ranked.recipe.name,
    itemsConsumed,
    dollarsRescued: round2(dollarsRescued),
    wasteRescuedKg: round2(wasteRescuedKg),
  };
}

export interface CookedTotals {
  mealsCooked: number;
  itemsRescued: number;
  dollarsRescued: number;
  wasteRescuedKg: number;
}

export function summarizeCookLog(log: CookLogEntry[]): CookedTotals {
  const totals = log.reduce(
    (acc, entry) => {
      acc.mealsCooked += 1;
      acc.itemsRescued += entry.itemsConsumed;
      acc.dollarsRescued += entry.dollarsRescued;
      acc.wasteRescuedKg += entry.wasteRescuedKg;
      return acc;
    },
    { mealsCooked: 0, itemsRescued: 0, dollarsRescued: 0, wasteRescuedKg: 0 },
  );
  return {
    ...totals,
    dollarsRescued: round2(totals.dollarsRescued),
    wasteRescuedKg: round2(totals.wasteRescuedKg),
  };
}
