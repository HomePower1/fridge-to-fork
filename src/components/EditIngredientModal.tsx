import { useId, useState } from 'react';
import type { IngredientInput, InventoryItem } from '../types';
import { lookupShelfLife, normalizeName } from '../data/shelfLife';
import { titleCase } from '../lib/format';
import { Modal } from './Modal';

interface EditIngredientModalProps {
  item: InventoryItem;
  onSave: (id: string, patch: Partial<IngredientInput>) => void;
  onClose: () => void;
}

export function EditIngredientModal({ item, onSave, onClose }: EditIngredientModalProps) {
  const formId = useId();
  const [form, setForm] = useState({
    name: item.name,
    category: item.category,
    quantity: item.quantity,
    unit: item.unit,
    purchaseDate: item.purchaseDate,
    opened: item.opened,
    shelfLifeDays: item.shelfLifeDays,
  });

  const handleNameChange = (value: string) => {
    const info = lookupShelfLife(value);
    setForm((prev) => ({
      ...prev,
      name: value,
      category: info ? info.category : prev.category,
      shelfLifeDays: info ? info.shelfLifeDays : prev.shelfLifeDays,
    }));
  };

  const handleSave = () => {
    const name = normalizeName(form.name) || item.name;
    const info = lookupShelfLife(name);
    const patch: Partial<IngredientInput> = {
      name,
      category: form.category.trim() || item.category,
      quantity: Math.max(1, Math.round(Number(form.quantity) || 1)),
      unit: form.unit.trim(),
      purchaseDate: form.purchaseDate,
      opened: form.opened,
      shelfLifeDays: Math.max(1, Math.round(Number(form.shelfLifeDays) || 1)),
      ...(info
        ? {
            price: info.price,
            weightKg: info.weightKg,
            spoilageRisk: info.spoilageRisk,
            pantryStable: info.pantryStable,
          }
        : {}),
    };
    onSave(item.id, patch);
    onClose();
  };

  const footer = (
    <div className="cook-modal__actions">
      <button type="button" className="btn btn--ghost-dark" onClick={onClose}>
        Cancel
      </button>
      <button type="button" className="btn btn--primary" onClick={handleSave}>
        Save changes
      </button>
    </div>
  );

  return (
    <Modal title={`Edit ${titleCase(item.name)}`} onClose={onClose} footer={footer}>
      <div className="edit-form">
        <div className="edit-form__field edit-form__field--wide">
          <label htmlFor={`${formId}-name`}>Name</label>
          <input
            id={`${formId}-name`}
            value={form.name}
            onChange={(e) => handleNameChange(e.target.value)}
          />
        </div>
        <div className="edit-form__field">
          <label htmlFor={`${formId}-category`}>Category</label>
          <input
            id={`${formId}-category`}
            value={form.category}
            onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
          />
        </div>
        <div className="edit-form__field edit-form__field--narrow">
          <label htmlFor={`${formId}-qty`}>Quantity</label>
          <input
            id={`${formId}-qty`}
            type="number"
            min={1}
            value={form.quantity}
            onChange={(e) => setForm((p) => ({ ...p, quantity: Number(e.target.value) }))}
          />
        </div>
        <div className="edit-form__field edit-form__field--narrow">
          <label htmlFor={`${formId}-unit`}>Unit</label>
          <input
            id={`${formId}-unit`}
            value={form.unit}
            onChange={(e) => setForm((p) => ({ ...p, unit: e.target.value }))}
          />
        </div>
        <div className="edit-form__field">
          <label htmlFor={`${formId}-date`}>Purchase date</label>
          <input
            id={`${formId}-date`}
            type="date"
            value={form.purchaseDate}
            onChange={(e) => setForm((p) => ({ ...p, purchaseDate: e.target.value }))}
          />
        </div>
        <div className="edit-form__field edit-form__field--narrow">
          <label htmlFor={`${formId}-shelf`}>Shelf life (days)</label>
          <input
            id={`${formId}-shelf`}
            type="number"
            min={1}
            value={form.shelfLifeDays}
            onChange={(e) => setForm((p) => ({ ...p, shelfLifeDays: Number(e.target.value) }))}
          />
        </div>
        <div className="edit-form__field edit-form__field--check">
          <label className="checkbox">
            <input
              type="checkbox"
              checked={form.opened}
              onChange={(e) => setForm((p) => ({ ...p, opened: e.target.checked }))}
            />
            <span>Opened (shortens shelf life)</span>
          </label>
        </div>
      </div>
    </Modal>
  );
}
