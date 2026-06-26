import { describe, expect, it } from 'vitest';
import { canonicalizeReceiptItems, normalizeAiRecipe, normalizeClassification } from '../ai';

describe('canonicalizeReceiptItems', () => {
  it('maps model output to canonical names and merges duplicates', () => {
    const result = canonicalizeReceiptItems([
      { name: 'CHEDDAR CHEESE', quantity: 1 },
      { name: 'roma tomatoes', quantity: 4 },
      { name: 'spinach', quantity: 2 },
      { name: 'Spinach', quantity: 1 },
    ]);
    const byName = new Map(result.map((item) => [item.name, item]));

    expect(byName.get('cheese')?.quantity).toBe(1);
    expect(byName.get('tomato')?.quantity).toBe(4);
    expect(byName.get('spinach')?.quantity).toBe(3); // merged 2 + 1
    expect(result.every((item) => item.recognized)).toBe(true);
  });

  it('keeps unknown items as custom (not recognized)', () => {
    const result = canonicalizeReceiptItems([{ name: 'dragon fruit', quantity: 1 }]);
    expect(result).toHaveLength(1);
    expect(result[0].name).toBe('dragon fruit');
    expect(result[0].recognized).toBe(false);
  });
});

describe('normalizeAiRecipe', () => {
  it('coerces a well-formed recipe and lowercases ingredients', () => {
    const recipe = normalizeAiRecipe(
      {
        name: 'Spinach Power Bowl',
        ingredients: ['Spinach', 'Rice'],
        optionalIngredients: ['Onions'],
        estimatedTimeMinutes: 25,
        difficulty: 'Medium',
        mealType: 'Lunch',
        healthScore: 90,
        instructions: ['Cook rice', 'Add spinach'],
      },
      0,
    );
    expect(recipe).not.toBeNull();
    expect(recipe?.ingredients).toEqual(['spinach', 'rice']);
    expect(recipe?.difficulty).toBe('Medium');
    expect(recipe?.mealType).toBe('Lunch');
    expect(recipe?.healthScore).toBe(90);
  });

  it('applies safe defaults and clamps out-of-range values', () => {
    const recipe = normalizeAiRecipe(
      { name: 'Mystery', ingredients: ['eggs'], healthScore: 999, estimatedTimeMinutes: -5 },
      2,
    );
    expect(recipe?.difficulty).toBe('Easy');
    expect(recipe?.mealType).toBe('Dinner');
    expect(recipe?.healthScore).toBe(100);
    expect(recipe?.estimatedTimeMinutes).toBe(1);
    expect(recipe?.optionalIngredients).toEqual([]);
    expect(recipe?.instructions).toEqual([]);
  });

  it('returns null when there are no usable ingredients', () => {
    expect(normalizeAiRecipe({ name: 'Empty', ingredients: [] }, 0)).toBeNull();
    expect(normalizeAiRecipe({ name: 'Bad', ingredients: 'not-an-array' }, 0)).toBeNull();
  });
});

describe('normalizeClassification', () => {
  it('coerces a valid classification and normalizes the name', () => {
    const info = normalizeClassification('Mango', {
      category: 'Fruit',
      shelfLifeDays: 7,
      spoilageRisk: 'high',
      price: 1.5,
      weightKg: 0.3,
      pantryStable: false,
    });
    expect(info).toEqual({
      name: 'mango',
      category: 'Fruit',
      shelfLifeDays: 7,
      spoilageRisk: 'high',
      price: 1.5,
      weightKg: 0.3,
      pantryStable: false,
    });
  });

  it('clamps out-of-range numbers and defaults a bad risk', () => {
    const info = normalizeClassification('quinoa', {
      category: 'Grain',
      shelfLifeDays: 99999,
      spoilageRisk: 'extreme',
      price: 9999,
      weightKg: 0,
      pantryStable: true,
    });
    expect(info?.shelfLifeDays).toBe(3650);
    expect(info?.spoilageRisk).toBe('medium');
    expect(info?.price).toBe(100);
    expect(info?.weightKg).toBe(0.01);
    expect(info?.pantryStable).toBe(true);
  });

  it('returns null when the model is unsure or category is Other/invalid', () => {
    expect(normalizeClassification('asdfqwer', { category: 'Other' })).toBeNull();
    expect(normalizeClassification('x', { category: 'Nonsense' })).toBeNull();
    expect(normalizeClassification('x', null)).toBeNull();
  });
});
