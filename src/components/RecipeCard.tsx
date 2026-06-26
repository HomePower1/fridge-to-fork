import type { RankedRecipe } from '../types';
import { titleCase } from '../lib/format';

interface RecipeCardProps {
  ranked: RankedRecipe;
  rank: number;
  onCook: (ranked: RankedRecipe) => void;
}

type ChipKind = 'rescued' | 'caution' | 'have';

function chipKind(ranked: RankedRecipe, ingredient: string): ChipKind {
  if (ranked.expiredUsed.includes(ingredient)) return 'caution';
  if (ranked.rescuedIngredients.includes(ingredient)) return 'rescued';
  return 'have';
}

export function RecipeCard({ ranked, rank, onCook }: RecipeCardProps) {
  const { recipe } = ranked;

  return (
    <article className="recipe-card">
      <div className="recipe-card__top">
        <div className="recipe-card__titles">
          <span className="recipe-card__rank">#{rank}</span>
          <h3 className="recipe-card__name">{recipe.name}</h3>
        </div>
        <span className="badge badge--meal">{recipe.mealType}</span>
      </div>

      <div className="recipe-card__meta">
        <span className="meta-pill">⏱ {recipe.estimatedTimeMinutes} min</span>
        <span className="meta-pill">🎚 {recipe.difficulty}</span>
        <span className="meta-pill">
          ❤ Health {recipe.healthScore}
        </span>
      </div>

      <div className="health-meter" aria-hidden="true">
        <div className="health-meter__fill" style={{ width: `${recipe.healthScore}%` }} />
      </div>

      <p className="recipe-card__reason">
        <span className="recipe-card__reason-label">Why this?</span> {ranked.reason}
      </p>

      {ranked.rescuedIngredients.length > 0 && (
        <p className="recipe-card__rescue">
          ♻ Rescues {ranked.rescuedIngredients.length} expiring{' '}
          {ranked.rescuedIngredients.length === 1 ? 'ingredient' : 'ingredients'}
        </p>
      )}

      <div className="recipe-card__ingredients">
        <span className="recipe-card__ing-label">From your fridge</span>
        <ul className="chip-list">
          {ranked.usedIngredients.map((ingredient) => {
            const kind = chipKind(ranked, ingredient);
            return (
              <li key={ingredient} className={`chip chip--${kind}`}>
                {kind === 'rescued' && <span aria-hidden="true">⚡ </span>}
                {kind === 'caution' && <span aria-hidden="true">⚠ </span>}
                {titleCase(ingredient)}
              </li>
            );
          })}
          {ranked.optionalUsed.map((ingredient) => (
            <li key={ingredient} className="chip chip--optional">
              {titleCase(ingredient)} <span className="chip__note">(optional)</span>
            </li>
          ))}
        </ul>
      </div>

      {ranked.missingIngredients.length > 0 && (
        <div className="recipe-card__ingredients">
          <span className="recipe-card__ing-label">Still need</span>
          <ul className="chip-list">
            {ranked.missingIngredients.map((ingredient) => (
              <li key={ingredient} className="chip chip--missing">
                {titleCase(ingredient)}
              </li>
            ))}
          </ul>
        </div>
      )}

      <details className="recipe-card__instructions">
        <summary>Cooking instructions</summary>
        <ol>
          {recipe.instructions.map((step, index) => (
            <li key={index}>{step}</li>
          ))}
        </ol>
      </details>

      <button type="button" className="btn btn--primary recipe-card__cook" onClick={() => onCook(ranked)}>
        🍳 Cook this meal
      </button>
    </article>
  );
}
