// Shared domain types for Fridge-to-Fork.

export type SpoilageRisk = 'low' | 'medium' | 'high';

// Urgency buckets shown on the dashboard.
export type UrgencyStatus = 'use-today' | 'use-soon' | 'fresh' | 'pantry-stable';

export type Difficulty = 'Easy' | 'Medium' | 'Hard';

export type MealType = 'Breakfast' | 'Lunch' | 'Dinner' | 'Snack';

// A single entry in the built-in shelf-life database.
export interface ShelfLifeInfo {
  name: string; // canonical lower-case key, e.g. "chicken breast"
  category: string;
  shelfLifeDays: number; // default shelf life when unopened
  spoilageRisk: SpoilageRisk;
  price: number; // rough estimated price in USD for a typical unit
  weightKg: number; // rough weight of a typical unit, used for waste estimates
  pantryStable: boolean; // long-lasting staple that lives in the pantry
}

// Raw user-entered grocery item (before freshness is computed).
export interface IngredientInput {
  id: string;
  name: string;
  category: string;
  quantity: number;
  unit: string;
  purchaseDate: string; // ISO date string (yyyy-mm-dd)
  opened: boolean;
  shelfLifeDays: number; // base shelf life when unopened
  spoilageRisk: SpoilageRisk;
  price: number;
  weightKg: number;
  pantryStable: boolean;
}

// An inventory item enriched with computed freshness data.
export interface InventoryItem extends IngredientInput {
  effectiveShelfLifeDays: number; // shelf life after opened adjustment
  expirationDate: string; // ISO date string
  daysLeft: number; // whole days until expiration (negative if expired)
  status: UrgencyStatus;
  expired: boolean;
}

export interface Recipe {
  id: string;
  name: string;
  ingredients: string[]; // required ingredients (canonical names)
  optionalIngredients: string[];
  estimatedTimeMinutes: number;
  difficulty: Difficulty;
  mealType: MealType;
  healthScore: number; // 0-100, higher is healthier
  instructions: string[];
}

// A recipe scored and annotated against the current inventory.
export interface RankedRecipe {
  recipe: Recipe;
  score: number;
  usedIngredients: string[]; // required ingredients the user already has
  missingIngredients: string[]; // required ingredients the user lacks
  optionalUsed: string[]; // optional ingredients the user has
  rescuedIngredients: string[]; // urgent ingredients this recipe helps use up
  expiredUsed: string[]; // owned-but-expired ingredients used (use caution)
  reason: string; // human-readable explanation of the recommendation
}

export interface ImpactSummary {
  totalIngredients: number;
  urgentIngredients: number;
  rescuableIngredients: number;
  dollarsSaved: number;
  wasteAvoidedKg: number;
}

// A record of a meal the user cooked, used for the cumulative impact tally.
export interface CookLogEntry {
  id: string;
  recipeId: string;
  recipeName: string;
  cookedAt: string; // ISO datetime
  itemsConsumed: number;
  dollarsRescued: number;
  wasteRescuedKg: number;
}

// An ingredient detected on a scanned/pasted receipt, pending user review.
export interface ParsedReceiptItem {
  id: string;
  rawLine: string;
  name: string; // canonical ingredient name
  quantity: number;
  recognized: boolean;
  include: boolean;
}
