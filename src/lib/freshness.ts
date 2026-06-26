import type { IngredientInput, InventoryItem, UrgencyStatus } from '../types';

export const MS_PER_DAY = 24 * 60 * 60 * 1000;

// When an item is opened we reduce its remaining shelf life modestly.
export const OPENED_SHELF_LIFE_FACTOR = 0.6;

// Boundaries (in whole days left) used to bucket items by urgency.
export const USE_SOON_MAX_DAYS = 3;

function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function addDays(date: Date, days: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
}

// Parse a yyyy-mm-dd string as local midnight (avoids UTC off-by-one issues).
export function parseISODate(value: string): Date {
  const [year, month, day] = value.split('-').map(Number);
  return new Date(year, (month ?? 1) - 1, day ?? 1);
}

export function toISODate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function todayISO(now: Date = new Date()): string {
  return toISODate(now);
}

// Effective shelf life after the "opened" adjustment (never below 1 day).
export function computeEffectiveShelfLife(shelfLifeDays: number, opened: boolean): number {
  if (!opened) return shelfLifeDays;
  return Math.max(1, Math.round(shelfLifeDays * OPENED_SHELF_LIFE_FACTOR));
}

export function computeExpirationDate(
  purchaseDate: string,
  effectiveShelfLifeDays: number,
): Date {
  return addDays(parseISODate(purchaseDate), effectiveShelfLifeDays);
}

// Whole days from `now` until the expiration date. Negative when expired.
export function computeDaysLeft(expiration: Date, now: Date = new Date()): number {
  return Math.round((startOfDay(expiration).getTime() - startOfDay(now).getTime()) / MS_PER_DAY);
}

// Map remaining days (and pantry-stable flag) to an urgency bucket.
//  - 0 or fewer days left (incl. expired) => use-today
//  - long-life pantry staples            => pantry-stable
//  - 1..3 days left                      => use-soon
//  - 4+ days left                        => fresh
export function classifyUrgency(daysLeft: number, pantryStable: boolean): UrgencyStatus {
  if (daysLeft <= 0) return 'use-today';
  if (pantryStable) return 'pantry-stable';
  if (daysLeft <= USE_SOON_MAX_DAYS) return 'use-soon';
  return 'fresh';
}

// Enrich a raw grocery entry with computed freshness data.
export function buildInventoryItem(input: IngredientInput, now: Date = new Date()): InventoryItem {
  const effectiveShelfLifeDays = computeEffectiveShelfLife(input.shelfLifeDays, input.opened);
  const expiration = computeExpirationDate(input.purchaseDate, effectiveShelfLifeDays);
  const daysLeft = computeDaysLeft(expiration, now);
  const status = classifyUrgency(daysLeft, input.pantryStable);
  return {
    ...input,
    effectiveShelfLifeDays,
    expirationDate: toISODate(expiration),
    daysLeft,
    status,
    expired: daysLeft < 0,
  };
}

export function enrichInventory(
  inputs: IngredientInput[],
  now: Date = new Date(),
): InventoryItem[] {
  return inputs.map((input) => buildInventoryItem(input, now));
}
