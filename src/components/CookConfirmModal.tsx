import { useMemo, useState } from 'react';
import type { CookLogEntry, InventoryItem, RankedRecipe } from '../types';
import { resolveCookableItems, summarizeCook, type Consumption } from '../lib/cook';
import { formatMoney, formatQuantity, titleCase } from '../lib/format';
import { Modal } from './Modal';

interface CookConfirmModalProps {
  ranked: RankedRecipe;
  inventory: InventoryItem[];
  onConfirm: (consumption: Consumption, summary: Omit<CookLogEntry, 'id' | 'cookedAt'>) => void;
  onClose: () => void;
}

export function CookConfirmModal({ ranked, inventory, onConfirm, onClose }: CookConfirmModalProps) {
  const cookables = useMemo(
    () => resolveCookableItems(ranked, inventory),
    [ranked, inventory],
  );

  // Expired ingredients default to "0" so the user has to opt in to using them.
  const [amounts, setAmounts] = useState<Consumption>(() => {
    const initial: Consumption = {};
    for (const cookable of cookables) {
      initial[cookable.item.id] = cookable.expired ? 0 : cookable.defaultAmount;
    }
    return initial;
  });

  const setAmount = (id: string, value: number, max: number) => {
    const clamped = Math.max(0, Math.min(max, Math.round(value)));
    setAmounts((prev) => ({ ...prev, [id]: clamped }));
  };

  const summary = summarizeCook(ranked, cookables, amounts);
  const nothingSelected = summary.itemsConsumed === 0;

  const footer = (
    <div className="cook-modal__footer">
      <p className="cook-modal__summary">
        Using <strong>{summary.itemsConsumed}</strong>{' '}
        {summary.itemsConsumed === 1 ? 'item' : 'items'}
        {summary.dollarsRescued > 0 && (
          <>
            {' '}
            · rescuing <strong>{formatMoney(summary.dollarsRescued)}</strong> of food
          </>
        )}
      </p>
      <div className="cook-modal__actions">
        <button type="button" className="btn btn--ghost-dark" onClick={onClose}>
          Cancel
        </button>
        <button
          type="button"
          className="btn btn--primary"
          disabled={nothingSelected}
          onClick={() => onConfirm(amounts, summary)}
        >
          ✅ I cooked this
        </button>
      </div>
    </div>
  );

  return (
    <Modal title={`Cook ${ranked.recipe.name}`} onClose={onClose} footer={footer}>
      <p className="cook-modal__intro">
        Confirm what you used. We&apos;ll subtract these from your fridge (items that hit zero are
        removed).
      </p>
      <ul className="cook-list">
        {cookables.map((cookable) => {
          const id = cookable.item.id;
          const amount = amounts[id] ?? 0;
          const remaining = cookable.item.quantity - amount;
          return (
            <li key={id} className="cook-list__row">
              <div className="cook-list__info">
                <span className="cook-list__name">
                  {titleCase(cookable.item.name)}
                  {cookable.optional && <span className="cook-list__tag">optional</span>}
                  {cookable.rescued && <span className="cook-list__tag cook-list__tag--rescue">expiring</span>}
                  {cookable.expired && (
                    <span className="cook-list__tag cook-list__tag--caution">expired</span>
                  )}
                </span>
                <span className="cook-list__have">
                  Have {formatQuantity(cookable.item.quantity, cookable.item.unit)} ·{' '}
                  {remaining > 0 ? `${remaining} left after` : 'removed after'}
                </span>
              </div>
              <div className="cook-list__stepper">
                <button
                  type="button"
                  className="stepper-btn"
                  aria-label={`Use one fewer ${cookable.item.name}`}
                  onClick={() => setAmount(id, amount - 1, cookable.item.quantity)}
                >
                  −
                </button>
                <input
                  type="number"
                  min={0}
                  max={cookable.item.quantity}
                  value={amount}
                  aria-label={`Amount of ${cookable.item.name} to use`}
                  onChange={(e) => setAmount(id, Number(e.target.value), cookable.item.quantity)}
                />
                <button
                  type="button"
                  className="stepper-btn"
                  aria-label={`Use one more ${cookable.item.name}`}
                  onClick={() => setAmount(id, amount + 1, cookable.item.quantity)}
                >
                  +
                </button>
              </div>
            </li>
          );
        })}
      </ul>
    </Modal>
  );
}
