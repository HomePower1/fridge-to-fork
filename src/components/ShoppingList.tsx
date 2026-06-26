import { useMemo, useState } from 'react';
import type { RankedRecipe } from '../types';
import { titleCase } from '../lib/format';

interface ShoppingListProps {
  ranked: RankedRecipe[];
}

export function ShoppingList({ ranked }: ShoppingListProps) {
  const list = useMemo(() => {
    const counts = new Map<string, number>();
    for (const recipe of ranked) {
      for (const missing of recipe.missingIngredients) {
        counts.set(missing, (counts.get(missing) ?? 0) + 1);
      }
    }
    return Array.from(counts.entries()).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  }, [ranked]);

  const [copied, setCopied] = useState(false);

  const copy = async () => {
    const text = list.map(([name]) => `- ${titleCase(name)}`).join('\n');
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <section className="panel" aria-label="Shopping list">
      <div className="panel__header panel__header--row">
        <div>
          <h2 className="panel__title">Smart shopping list</h2>
          <p className="panel__subtitle">
            Ingredients that would unlock more of your recommended meals.
          </p>
        </div>
        {list.length > 0 && (
          <button type="button" className="btn btn--ghost-dark" onClick={() => void copy()}>
            {copied ? 'Copied!' : 'Copy list'}
          </button>
        )}
      </div>

      {list.length === 0 ? (
        <p className="shopping-empty">
          🎉 You can make every recommended meal with what you already have.
        </p>
      ) : (
        <ul className="shopping-list">
          {list.map(([name, count]) => (
            <li key={name} className="shopping-item">
              <span>{titleCase(name)}</span>
              {count > 1 && (
                <span className="shopping-item__count" title={`Used by ${count} recommended meals`}>
                  ×{count} meals
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
