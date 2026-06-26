import { useId, useState } from 'react';
import type { FormEvent } from 'react';
import type { IngredientInput } from '../types';
import { DEFAULT_SHELF_LIFE, KNOWN_INGREDIENT_NAMES, lookupShelfLife } from '../data/shelfLife';
import { createIngredientInput } from '../lib/ingredient';
import { todayISO } from '../lib/freshness';

interface AddIngredientFormProps {
  onAdd: (input: IngredientInput) => void;
}

const emptyState = () => ({
  name: '',
  category: '',
  quantity: 1,
  unit: '',
  purchaseDate: todayISO(),
  opened: false,
  shelfLifeDays: DEFAULT_SHELF_LIFE.shelfLifeDays,
});

export function AddIngredientForm({ onAdd }: AddIngredientFormProps) {
  const formId = useId();
  const [form, setForm] = useState(emptyState);
  const [recognized, setRecognized] = useState(false);

  // Auto-fill category and shelf life when the typed name is recognized.
  const handleNameChange = (value: string) => {
    const info = lookupShelfLife(value);
    setRecognized(Boolean(info));
    setForm((prev) => ({
      ...prev,
      name: value,
      category: info ? info.category : prev.category,
      shelfLifeDays: info ? info.shelfLifeDays : prev.shelfLifeDays,
    }));
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const name = form.name.trim();
    if (!name) return;

    onAdd(
      createIngredientInput({
        name,
        category: form.category,
        quantity: Number(form.quantity),
        unit: form.unit,
        purchaseDate: form.purchaseDate,
        opened: form.opened,
        shelfLifeDays: Number(form.shelfLifeDays),
      }),
    );

    setForm({ ...emptyState() });
    setRecognized(false);
  };

  return (
    <section className="panel" aria-labelledby={`${formId}-heading`}>
      <h2 id={`${formId}-heading`} className="panel__title">
        Add an ingredient
      </h2>
      <form className="add-form" onSubmit={handleSubmit}>
        <div className="add-form__field add-form__field--wide">
          <label htmlFor={`${formId}-name`}>Name</label>
          <input
            id={`${formId}-name`}
            list={`${formId}-known`}
            value={form.name}
            onChange={(e) => handleNameChange(e.target.value)}
            placeholder="e.g. spinach"
            autoComplete="off"
            required
          />
          <datalist id={`${formId}-known`}>
            {KNOWN_INGREDIENT_NAMES.map((name) => (
              <option key={name} value={name} />
            ))}
          </datalist>
          {recognized && (
            <span className="add-form__hint">Recognized — shelf life &amp; price auto-filled.</span>
          )}
        </div>

        <div className="add-form__field">
          <label htmlFor={`${formId}-category`}>Category</label>
          <input
            id={`${formId}-category`}
            value={form.category}
            onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
            placeholder="e.g. Vegetable"
          />
        </div>

        <div className="add-form__field add-form__field--narrow">
          <label htmlFor={`${formId}-quantity`}>Quantity</label>
          <input
            id={`${formId}-quantity`}
            type="number"
            min={1}
            step={1}
            value={form.quantity}
            onChange={(e) => setForm((p) => ({ ...p, quantity: Number(e.target.value) }))}
          />
        </div>

        <div className="add-form__field add-form__field--narrow">
          <label htmlFor={`${formId}-unit`}>Unit</label>
          <input
            id={`${formId}-unit`}
            value={form.unit}
            onChange={(e) => setForm((p) => ({ ...p, unit: e.target.value }))}
            placeholder="bag, lb…"
          />
        </div>

        <div className="add-form__field">
          <label htmlFor={`${formId}-date`}>Purchase date</label>
          <input
            id={`${formId}-date`}
            type="date"
            value={form.purchaseDate}
            max={todayISO()}
            onChange={(e) => setForm((p) => ({ ...p, purchaseDate: e.target.value }))}
            required
          />
        </div>

        <div className="add-form__field add-form__field--narrow">
          <label htmlFor={`${formId}-shelf`}>Shelf life (days)</label>
          <input
            id={`${formId}-shelf`}
            type="number"
            min={1}
            step={1}
            value={form.shelfLifeDays}
            onChange={(e) => setForm((p) => ({ ...p, shelfLifeDays: Number(e.target.value) }))}
            required
          />
        </div>

        <div className="add-form__field add-form__field--check">
          <label htmlFor={`${formId}-opened`} className="checkbox">
            <input
              id={`${formId}-opened`}
              type="checkbox"
              checked={form.opened}
              onChange={(e) => setForm((p) => ({ ...p, opened: e.target.checked }))}
            />
            <span>Opened (shortens shelf life)</span>
          </label>
        </div>

        <div className="add-form__submit">
          <button type="submit" className="btn btn--primary">
            Add to fridge
          </button>
        </div>
      </form>
    </section>
  );
}
