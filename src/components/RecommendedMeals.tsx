import type { RankedRecipe } from '../types';
import { RecipeCard } from './RecipeCard';

interface RecommendedMealsProps {
  ranked: RankedRecipe[];
  showMeals: boolean;
  onGenerate: () => void;
  onCook: (ranked: RankedRecipe) => void;
  hasItems: boolean;
  maxResults?: number;
}

export function RecommendedMeals({
  ranked,
  showMeals,
  onGenerate,
  onCook,
  hasItems,
  maxResults = 6,
}: RecommendedMealsProps) {
  const topRecipes = ranked.slice(0, maxResults);

  return (
    <section className="panel" id="recommended-meals" aria-label="Recommended meals">
      <div className="panel__header">
        <h2 className="panel__title">Recommended meals</h2>
        <p className="panel__subtitle">
          Freshness-aware: meals that use your soon-to-expire ingredients first.
        </p>
      </div>

      {!showMeals ? (
        <div className="generate-cta">
          <p>
            Ready to cook? Generate meal ideas ranked to rescue the ingredients closest to
            spoiling.
          </p>
          <button
            type="button"
            className="btn btn--primary btn--lg"
            onClick={onGenerate}
            disabled={!hasItems}
          >
            🍳 Generate Meal Ideas
          </button>
          {!hasItems && (
            <span className="generate-cta__hint">Add ingredients first to unlock meal ideas.</span>
          )}
        </div>
      ) : topRecipes.length === 0 ? (
        <div className="empty-state">
          <span className="empty-state__emoji" aria-hidden="true">
            🍽
          </span>
          <h3>No meal ideas yet</h3>
          <p>Add a few ingredients (or load the demo fridge) and we&apos;ll suggest meals.</p>
        </div>
      ) : (
        <>
          <p className="recommend-note">
            Showing {topRecipes.length} of {ranked.length} matching {ranked.length === 1 ? 'recipe' : 'recipes'}, ranked by
            urgency, ingredients you have, and health.
          </p>
          <div className="recipe-grid">
            {topRecipes.map((item, index) => (
              <RecipeCard key={item.recipe.id} ranked={item} rank={index + 1} onCook={onCook} />
            ))}
          </div>
        </>
      )}
    </section>
  );
}
