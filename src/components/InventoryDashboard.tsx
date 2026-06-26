import type { InventoryItem, UrgencyStatus } from '../types';
import { STATUS_ORDER } from '../lib/format';
import { UrgencySection } from './UrgencySection';

interface InventoryDashboardProps {
  items: InventoryItem[];
  onRemove: (id: string) => void;
  onEdit: (item: InventoryItem) => void;
  onLoadDemo: () => void;
}

function groupByStatus(items: InventoryItem[]): Record<UrgencyStatus, InventoryItem[]> {
  const groups: Record<UrgencyStatus, InventoryItem[]> = {
    'use-today': [],
    'use-soon': [],
    fresh: [],
    'pantry-stable': [],
  };
  for (const item of items) {
    groups[item.status].push(item);
  }
  // Within a group, surface the most urgent (fewest days left) first.
  for (const status of STATUS_ORDER) {
    groups[status].sort((a, b) => a.daysLeft - b.daysLeft);
  }
  return groups;
}

export function InventoryDashboard({ items, onRemove, onEdit, onLoadDemo }: InventoryDashboardProps) {
  if (items.length === 0) {
    return (
      <section className="panel">
        <h2 className="panel__title">Your fridge</h2>
        <div className="empty-state">
          <span className="empty-state__emoji" aria-hidden="true">
            🧊
          </span>
          <h3>Your fridge is empty</h3>
          <p>
            Add ingredients above, or load a sample fridge to see freshness tracking and
            meal ideas in action.
          </p>
          <button type="button" className="btn btn--primary" onClick={onLoadDemo}>
            Load Demo Fridge
          </button>
        </div>
      </section>
    );
  }

  const groups = groupByStatus(items);

  return (
    <section className="panel" aria-label="Inventory dashboard">
      <div className="panel__header">
        <h2 className="panel__title">Your fridge</h2>
        <p className="panel__subtitle">{items.length} ingredients tracked by freshness</p>
      </div>
      <div className="dashboard-grid">
        {STATUS_ORDER.map((status) => (
          <UrgencySection
            key={status}
            status={status}
            items={groups[status]}
            onRemove={onRemove}
            onEdit={onEdit}
          />
        ))}
      </div>
    </section>
  );
}
