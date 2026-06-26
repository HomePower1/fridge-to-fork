import type { InventoryItem, UrgencyStatus } from '../types';
import { STATUS_META } from '../lib/format';
import { IngredientCard } from './IngredientCard';

interface UrgencySectionProps {
  status: UrgencyStatus;
  items: InventoryItem[];
  onRemove: (id: string) => void;
  onEdit: (item: InventoryItem) => void;
}

export function UrgencySection({ status, items, onRemove, onEdit }: UrgencySectionProps) {
  const meta = STATUS_META[status];

  return (
    <section className={`urgency urgency--${meta.className}`}>
      <header className="urgency__header">
        <h3 className="urgency__title">
          <span aria-hidden="true">{meta.emoji}</span> {meta.label}
          <span className="urgency__count">{items.length}</span>
        </h3>
        <p className="urgency__description">{meta.description}</p>
      </header>

      {items.length === 0 ? (
        <p className="urgency__empty">No items in this group.</p>
      ) : (
        <ul className="urgency__list">
          {items.map((item) => (
            <IngredientCard key={item.id} item={item} onRemove={onRemove} onEdit={onEdit} />
          ))}
        </ul>
      )}
    </section>
  );
}
