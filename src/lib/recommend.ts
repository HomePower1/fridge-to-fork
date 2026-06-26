import type { InventoryItem, RankedRecipe, Recipe, UrgencyStatus } from '../types';
import { RECIPES } from '../data/recipes';
import { normalizeName } from '../data/shelfLife';

// How much each urgency bucket contributes to a recipe's score when one of its
// ingredients is in that bucket. Soon-to-expire items are worth the most.
const URGENCY_WEIGHT: Record<UrgencyStatus, number> = {
  'use-today': 10,
  'use-soon': 6,
  fresh: 1.5,
  'pantry-stable': 1,
};

// Expired ingredients are de-prioritized: we still surface them but we don't
// want the engine to aggressively push recipes built on spoiled food.
const EXPIRED_WEIGHT_FACTOR = 0.4;

const HAVE_WEIGHT = 2.5; // reward using ingredients already in the fridge
const MISSING_PENALTY = 4; // penalize each ingredient the user must buy
const HEALTH_WEIGHT = 0.03; // healthScore (0-100) contributes up to ~3 points
const OPTIONAL_WEIGHT = 0.5; // small bonus for usable optional ingredients

export interface RankOptions {
  recipes?: Recipe[];
}

function isUrgent(status: UrgencyStatus): boolean {
  return status === 'use-today' || status === 'use-soon';
}

// Build a name -> item map, keeping the most urgent (fewest days left) entry
// when the user has duplicates of the same ingredient.
export function buildInventoryMap(inventory: InventoryItem[]): Map<string, InventoryItem> {
  const map = new Map<string, InventoryItem>();
  for (const item of inventory) {
    const key = normalizeName(item.name);
    const existing = map.get(key);
    if (!existing || item.daysLeft < existing.daysLeft) {
      map.set(key, item);
    }
  }
  return map;
}

function buildReason(
  usedIngredients: string[],
  missingIngredients: string[],
  rescuedIngredients: string[],
  expiredUsed: string[],
): string {
  const parts: string[] = [];

  if (rescuedIngredients.length > 0) {
    parts.push(
      `Helps you use ${rescuedIngredients.length} soon-to-expire ${
        rescuedIngredients.length === 1 ? 'ingredient' : 'ingredients'
      } (${rescuedIngredients.join(', ')}) before they spoil.`,
    );
  } else {
    parts.push(
      `Uses ${usedIngredients.length} ${
        usedIngredients.length === 1 ? 'ingredient' : 'ingredients'
      } you already have.`,
    );
  }

  if (missingIngredients.length === 0) {
    parts.push('You have everything you need to make it right now.');
  } else {
    parts.push(
      `Only ${missingIngredients.length} more to grab: ${missingIngredients.join(', ')}.`,
    );
  }

  if (expiredUsed.length > 0) {
    parts.push(
      `Heads up: ${expiredUsed.join(', ')} may be past prime — check before using.`,
    );
  }

  return parts.join(' ');
}

function scoreRecipe(recipe: Recipe, invMap: Map<string, InventoryItem>): RankedRecipe {
  const usedIngredients: string[] = [];
  const missingIngredients: string[] = [];
  const rescuedIngredients: string[] = [];
  const expiredUsed: string[] = [];

  let urgencyScore = 0;
  for (const ingredient of recipe.ingredients) {
    const item = invMap.get(normalizeName(ingredient));
    if (!item) {
      missingIngredients.push(ingredient);
      continue;
    }
    usedIngredients.push(ingredient);

    let weight = URGENCY_WEIGHT[item.status];
    if (item.expired) {
      weight *= EXPIRED_WEIGHT_FACTOR;
      expiredUsed.push(ingredient);
    } else if (isUrgent(item.status)) {
      rescuedIngredients.push(ingredient);
    }
    urgencyScore += weight;
  }

  const optionalUsed = recipe.optionalIngredients.filter((ingredient) =>
    invMap.has(normalizeName(ingredient)),
  );

  const score =
    urgencyScore +
    HAVE_WEIGHT * usedIngredients.length -
    MISSING_PENALTY * missingIngredients.length +
    HEALTH_WEIGHT * recipe.healthScore +
    OPTIONAL_WEIGHT * optionalUsed.length;

  return {
    recipe,
    score,
    usedIngredients,
    missingIngredients,
    optionalUsed,
    rescuedIngredients,
    expiredUsed,
    reason: buildReason(usedIngredients, missingIngredients, rescuedIngredients, expiredUsed),
  };
}

// Rank recipes against the current inventory. Only recipes that use at least
// one ingredient the user already has are returned, sorted best-first.
export function rankRecipes(
  inventory: InventoryItem[],
  options: RankOptions = {},
): RankedRecipe[] {
  const recipes = options.recipes ?? RECIPES;
  const invMap = buildInventoryMap(inventory);

  return recipes
    .map((recipe) => scoreRecipe(recipe, invMap))
    .filter((ranked) => ranked.usedIngredients.length > 0)
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      if (b.rescuedIngredients.length !== a.rescuedIngredients.length) {
        return b.rescuedIngredients.length - a.rescuedIngredients.length;
      }
      if (a.missingIngredients.length !== b.missingIngredients.length) {
        return a.missingIngredients.length - b.missingIngredients.length;
      }
      if (b.recipe.healthScore !== a.recipe.healthScore) {
        return b.recipe.healthScore - a.recipe.healthScore;
      }
      return a.recipe.name.localeCompare(b.recipe.name);
    });
}
