import { useMemo, useState } from 'react';
import type { InventoryItem, RankedRecipe, Recipe } from '../types';
import { rankRecipes } from '../lib/recommend';
import { generateRecipes } from '../lib/ai';
import { RecipeCard } from './RecipeCard';

interface AiRecipesProps {
  items: InventoryItem[];
  hasItems: boolean;
  onCook: (ranked: RankedRecipe) => void;
}

export function AiRecipes({ items, hasItems, onCook }: AiRecipesProps) {
  const [recipes, setRecipes] = useState<Recipe[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Annotate AI recipes against the inventory using the same ranking engine, so
  // they get used/missing/rescued chips and work with the Cook flow.
  const ranked = useMemo(
    () => (recipes ? rankRecipes(items, { recipes }) : []),
    [items, recipes],
  );

  const handleGenerate = async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await generateRecipes(items, 3);
      setRecipes(result);
      if (result.length === 0) {
        setError('The model didn’t return usable recipes this time — try again.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not generate recipes.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="panel" aria-label="AI chef">
      <div className="panel__header panel__header--row">
        <div>
          <h2 className="panel__title">✨ AI Chef</h2>
          <p className="panel__subtitle">
            Fresh recipe ideas invented for your exact fridge by gpt-5.4, urgent items first.
          </p>
        </div>
        <button
          type="button"
          className="btn btn--primary"
          onClick={() => void handleGenerate()}
          disabled={!hasItems || loading}
        >
          {loading ? 'Thinking…' : recipes ? '↻ Regenerate' : '✨ Suggest AI recipes'}
        </button>
      </div>

      {!hasItems && (
        <p className="ai-hint">Add ingredients first, then let the AI chef improvise.</p>
      )}
      {error && <p className="receipt__error">{error}</p>}

      {loading && (
        <div className="ai-loading">
          <div className="progress progress--indeterminate">
            <div className="progress__bar" />
          </div>
          <span>Inventing recipes from your soon-to-expire ingredients…</span>
        </div>
      )}

      {!loading && ranked.length > 0 && (
        <div className="recipe-grid">
          {ranked.map((item, index) => (
            <RecipeCard key={item.recipe.id} ranked={item} rank={index + 1} onCook={onCook} />
          ))}
        </div>
      )}

      {!loading && !error && recipes !== null && ranked.length === 0 && (
        <p className="ai-hint">
          The model’s ideas didn’t match what’s in your fridge — try regenerating.
        </p>
      )}
    </section>
  );
}
