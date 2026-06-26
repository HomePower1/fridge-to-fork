import { describe, expect, it } from 'vitest';
import type { IngredientInput } from '../../types';
import {
  buildInventoryItem,
  classifyUrgency,
  computeDaysLeft,
  computeEffectiveShelfLife,
  computeExpirationDate,
} from '../freshness';

// Fixed reference "today" so the date math is deterministic.
const NOW = new Date(2026, 5, 25); // 2026-06-25, local midnight

function isoDaysAgo(days: number): string {
  const d = new Date(2026, 5, 25 - days);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function makeInput(overrides: Partial<IngredientInput>): IngredientInput {
  return {
    id: 'test',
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

describe('computeEffectiveShelfLife', () => {
  it('leaves unopened shelf life unchanged', () => {
    expect(computeEffectiveShelfLife(5, false)).toBe(5);
    expect(computeEffectiveShelfLife(730, false)).toBe(730);
  });

  it('reduces shelf life modestly when opened', () => {
    expect(computeEffectiveShelfLife(10, true)).toBe(6); // round(6.0)
    expect(computeEffectiveShelfLife(7, true)).toBe(4); // round(4.2)
  });

  it('never drops below 1 day when opened', () => {
    expect(computeEffectiveShelfLife(1, true)).toBe(1);
    expect(computeEffectiveShelfLife(2, true)).toBe(1); // round(1.2)
  });
});

describe('classifyUrgency', () => {
  it('flags expired or zero-day items as use-today', () => {
    expect(classifyUrgency(0, false)).toBe('use-today');
    expect(classifyUrgency(-3, false)).toBe('use-today');
  });

  it('classifies 1-3 days left as use-soon', () => {
    expect(classifyUrgency(1, false)).toBe('use-soon');
    expect(classifyUrgency(3, false)).toBe('use-soon');
  });

  it('classifies 4+ days left as fresh', () => {
    expect(classifyUrgency(4, false)).toBe('fresh');
    expect(classifyUrgency(30, false)).toBe('fresh');
  });

  it('classifies long-life staples as pantry-stable', () => {
    expect(classifyUrgency(100, true)).toBe('pantry-stable');
    // Pantry flag overrides the use-soon window...
    expect(classifyUrgency(2, true)).toBe('pantry-stable');
  });

  it('still flags a genuinely expired pantry item as use-today', () => {
    expect(classifyUrgency(0, true)).toBe('use-today');
    expect(classifyUrgency(-1, true)).toBe('use-today');
  });
});

describe('computeDaysLeft', () => {
  it('returns full shelf life for an item bought today', () => {
    const expiration = computeExpirationDate(isoDaysAgo(0), 5);
    expect(computeDaysLeft(expiration, NOW)).toBe(5);
  });

  it('counts down as the purchase date recedes', () => {
    expect(computeDaysLeft(computeExpirationDate(isoDaysAgo(4), 5), NOW)).toBe(1);
    expect(computeDaysLeft(computeExpirationDate(isoDaysAgo(2), 2), NOW)).toBe(0);
  });

  it('returns negative days for expired items', () => {
    expect(computeDaysLeft(computeExpirationDate(isoDaysAgo(10), 5), NOW)).toBe(-5);
  });
});

describe('buildInventoryItem', () => {
  it('marks chicken bought 2 days ago (2-day shelf life) as use-today', () => {
    const item = buildInventoryItem(
      makeInput({ name: 'chicken breast', purchaseDate: isoDaysAgo(2), shelfLifeDays: 2 }),
      NOW,
    );
    expect(item.daysLeft).toBe(0);
    expect(item.status).toBe('use-today');
    expect(item.expired).toBe(false);
  });

  it('marks spinach bought 4 days ago (5-day shelf life) as use-soon', () => {
    const item = buildInventoryItem(
      makeInput({ purchaseDate: isoDaysAgo(4), shelfLifeDays: 5 }),
      NOW,
    );
    expect(item.daysLeft).toBe(1);
    expect(item.status).toBe('use-soon');
  });

  it('keeps long-life rice as pantry-stable', () => {
    const item = buildInventoryItem(
      makeInput({
        name: 'rice',
        purchaseDate: isoDaysAgo(20),
        shelfLifeDays: 730,
        pantryStable: true,
      }),
      NOW,
    );
    expect(item.status).toBe('pantry-stable');
    expect(item.daysLeft).toBe(710);
  });

  it('flags an item past its date as expired but grouped under use-today', () => {
    const item = buildInventoryItem(
      makeInput({ purchaseDate: isoDaysAgo(10), shelfLifeDays: 5 }),
      NOW,
    );
    expect(item.daysLeft).toBe(-5);
    expect(item.expired).toBe(true);
    expect(item.status).toBe('use-today');
  });

  it('shortens shelf life for opened items', () => {
    const item = buildInventoryItem(
      makeInput({ name: 'milk', purchaseDate: isoDaysAgo(0), shelfLifeDays: 7, opened: true }),
      NOW,
    );
    expect(item.effectiveShelfLifeDays).toBe(4);
    expect(item.daysLeft).toBe(4);
    expect(item.status).toBe('fresh');
  });
});
