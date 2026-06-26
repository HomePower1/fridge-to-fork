import { describe, expect, it } from 'vitest';
import {
  extractQuantity,
  matchIngredient,
  parseReceipt,
  SAMPLE_RECEIPT_TEXT,
} from '../receipt';

describe('matchIngredient', () => {
  it('matches common receipt wording to canonical names', () => {
    expect(matchIngredient('CHICKEN BREAST 1.2LB')).toBe('chicken breast');
    expect(matchIngredient('2 SPINACH BABY ORG')).toBe('spinach');
    expect(matchIngredient('ROMA TOMATOES x4')).toBe('tomato');
    expect(matchIngredient('GREEK YOGURT VANILLA')).toBe('greek yogurt');
    expect(matchIngredient('CHEDDAR CHEESE BLOCK')).toBe('cheese');
    expect(matchIngredient('HASS AVOCADO')).toBe('avocado');
  });

  it('returns null for non-ingredient lines', () => {
    expect(matchIngredient('PAPER TOWELS 6PK')).toBeNull();
    expect(matchIngredient('SUBTOTAL $39.49')).toBeNull();
    expect(matchIngredient('THANK YOU FOR SHOPPING')).toBeNull();
  });
});

describe('extractQuantity', () => {
  it('reads a leading count', () => {
    expect(extractQuantity('2 SPINACH BABY ORG $3.50')).toBe(2);
  });

  it('reads "x4" style counts', () => {
    expect(extractQuantity('ROMA TOMATOES x4 $2.80')).toBe(4);
    expect(extractQuantity('4x APPLES')).toBe(4);
  });

  it('does not mistake a price for a quantity', () => {
    expect(extractQuantity('CHICKEN BREAST 1.2LB $7.20')).toBe(1);
    expect(extractQuantity('BANANAS $1.40')).toBe(1);
  });
});

describe('parseReceipt', () => {
  it('extracts recognized ingredients from a realistic receipt', () => {
    const items = parseReceipt(SAMPLE_RECEIPT_TEXT);
    const byName = new Map(items.map((item) => [item.name, item]));

    expect(items).toHaveLength(9);
    expect(byName.get('spinach')?.quantity).toBe(2);
    expect(byName.get('tomato')?.quantity).toBe(4);
    expect(byName.get('chicken breast')).toBeDefined();
    expect(byName.has('cheese')).toBe(true);
    expect(items.every((item) => item.recognized)).toBe(true);
    // Non-food lines are ignored.
    expect(items.some((item) => item.name.includes('paper'))).toBe(false);
  });

  it('merges duplicate ingredients and sums their quantities', () => {
    const items = parseReceipt('2 SPINACH\n3 SPINACH ORG\nBANANAS');
    const spinach = items.find((item) => item.name === 'spinach');
    expect(items).toHaveLength(2);
    expect(spinach?.quantity).toBe(5);
  });

  it('returns nothing for text with no recognizable ingredients', () => {
    expect(parseReceipt('PAPER TOWELS\nDISH SOAP\nSUBTOTAL 12.00')).toEqual([]);
  });
});
