import type { IngredientInput, ShelfLifeInfo } from '../types';
import { DEFAULT_SHELF_LIFE, lookupShelfLife, normalizeName } from '../data/shelfLife';
import { makeId } from './id';

export interface NewIngredientFields {
  name: string;
  category?: string;
  quantity: number;
  unit: string;
  purchaseDate: string;
  opened: boolean;
  shelfLifeDays?: number;
}

// Factory that turns user/sample input into a stored IngredientInput, filling
// in category, price, weight, spoilage risk and shelf life from the built-in
// database when the ingredient is recognized (falling back to safe defaults).
export function createIngredientInput(fields: NewIngredientFields): IngredientInput {
  const name = normalizeName(fields.name);
  const info = lookupShelfLife(name) ?? DEFAULT_SHELF_LIFE;
  const quantity = Number.isFinite(fields.quantity) && fields.quantity > 0 ? fields.quantity : 1;

  return {
    id: makeId(),
    name,
    category: fields.category?.trim() || info.category,
    quantity,
    unit: fields.unit.trim(),
    purchaseDate: fields.purchaseDate,
    opened: fields.opened,
    shelfLifeDays:
      fields.shelfLifeDays && fields.shelfLifeDays > 0
        ? Math.round(fields.shelfLifeDays)
        : info.shelfLifeDays,
    spoilageRisk: info.spoilageRisk,
    price: info.price,
    weightKg: info.weightKg,
    pantryStable: info.pantryStable,
  };
}

// Turn a (looked-up or AI-classified) ShelfLifeInfo into a patch for an existing
// inventory item — used to upgrade an item from the "Other" default.
export function shelfLifeToPatch(info: ShelfLifeInfo): Partial<IngredientInput> {
  return {
    category: info.category,
    shelfLifeDays: info.shelfLifeDays,
    spoilageRisk: info.spoilageRisk,
    price: info.price,
    weightKg: info.weightKg,
    pantryStable: info.pantryStable,
  };
}
