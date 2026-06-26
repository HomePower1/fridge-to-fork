import type { InventoryItem } from '../types';
import { STATUS_META, formatDaysLeft, formatQuantity, formatShortDate, titleCase } from '../lib/format';

interface IngredientCardProps {
  item: InventoryItem;
  onRemove: (id: string) => void;
  onEdit: (item: InventoryItem) => void;
}

export function IngredientCard({ item, onRemove, onEdit }: IngredientCardProps) {
  const meta = STATUS_META[item.status];

  return (
    <li className={`ingredient-card ingredient-card--${meta.className}`}>
      <div className="ingredient-card__main">
        <div className="ingredient-card__heading">
          <span className="ingredient-card__name">{titleCase(item.name)}</span>
          <span className={`badge badge--${meta.className}`}>
            {meta.emoji} {meta.label}
          </span>
        </div>

        <div className="ingredient-card__meta">
          <span>{item.category}</span>
          <span aria-hidden="true">•</span>
          <span>{formatQuantity(item.quantity, item.unit)}</span>
          {item.opened && <span className="tag tag--opened">Opened</span>}
        </div>

        <div className="ingredient-card__freshness">
          <span className={item.expired ? 'days-left days-left--expired' : 'days-left'}>
            {formatDaysLeft(item.daysLeft)}
          </span>
          <span className="ingredient-card__bestby">
            {item.expired ? 'due' : 'best by'} {formatShortDate(item.expirationDate)}
          </span>
          {item.expired && <span className="tag tag--caution">Use caution</span>}
        </div>
      </div>

      <div className="ingredient-card__actions">
        <button
          type="button"
          className="icon-btn"
          aria-label={`Edit ${titleCase(item.name)}`}
          title="Edit"
          onClick={() => onEdit(item)}
        >
          ✎
        </button>
        <button
          type="button"
          className="icon-btn"
          aria-label={`Remove ${titleCase(item.name)}`}
          title="Remove"
          onClick={() => onRemove(item.id)}
        >
          ✕
        </button>
      </div>
    </li>
  );
}
