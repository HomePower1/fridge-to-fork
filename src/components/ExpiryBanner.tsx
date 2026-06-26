import { useState } from 'react';
import type { InventoryItem } from '../types';
import { titleCase } from '../lib/format';

interface ExpiryBannerProps {
  items: InventoryItem[];
  onSeeMeals: () => void;
}

function names(items: InventoryItem[], max = 3): string {
  const list = items.slice(0, max).map((item) => titleCase(item.name));
  const extra = items.length - list.length;
  return extra > 0 ? `${list.join(', ')} +${extra} more` : list.join(', ');
}

export function ExpiryBanner({ items, onSeeMeals }: ExpiryBannerProps) {
  const [dismissed, setDismissed] = useState(false);

  const today = items.filter((item) => item.status === 'use-today');
  const soon = items.filter((item) => item.status === 'use-soon');

  if (dismissed || today.length + soon.length === 0) return null;

  const urgent = today.length > 0;

  return (
    <aside className={`expiry-banner ${urgent ? 'expiry-banner--urgent' : 'expiry-banner--soon'}`} role="status">
      <span className="expiry-banner__icon" aria-hidden="true">
        {urgent ? '⏰' : '🗓'}
      </span>
      <div className="expiry-banner__text">
        {today.length > 0 && (
          <p>
            <strong>
              {today.length} {today.length === 1 ? 'item needs' : 'items need'} cooking today
            </strong>{' '}
            — {names(today)}.
          </p>
        )}
        {soon.length > 0 && (
          <p className="expiry-banner__soon">
            {soon.length} more to use within a few days — {names(soon)}.
          </p>
        )}
      </div>
      <div className="expiry-banner__actions">
        <button type="button" className="btn btn--primary btn--sm" onClick={onSeeMeals}>
          See meal ideas →
        </button>
        <button
          type="button"
          className="expiry-banner__close"
          aria-label="Dismiss"
          onClick={() => setDismissed(true)}
        >
          ✕
        </button>
      </div>
    </aside>
  );
}
