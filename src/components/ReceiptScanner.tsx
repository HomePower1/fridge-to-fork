import { useState } from 'react';
import type { IngredientInput, ParsedReceiptItem } from '../types';
import { KNOWN_INGREDIENT_NAMES, normalizeName } from '../data/shelfLife';
import { parseReceipt, SAMPLE_RECEIPT_TEXT } from '../lib/receipt';
import { extractReceiptImage } from '../lib/ai';
import { createIngredientInput } from '../lib/ingredient';
import { makeId } from '../lib/id';
import { todayISO } from '../lib/freshness';
import { Modal } from './Modal';

interface ReceiptScannerProps {
  onAdd: (inputs: IngredientInput[]) => void;
  onClose: () => void;
  aiEnabled: boolean;
  extractImage?: (file: File) => Promise<ParsedReceiptItem[]>;
}

type Stage = 'input' | 'scanning' | 'review';

export function ReceiptScanner({
  onAdd,
  onClose,
  aiEnabled,
  extractImage = extractReceiptImage,
}: ReceiptScannerProps) {
  const [stage, setStage] = useState<Stage>('input');
  const [error, setError] = useState<string | null>(null);
  const [pastedText, setPastedText] = useState('');
  const [purchaseDate, setPurchaseDate] = useState(todayISO());
  const [items, setItems] = useState<ParsedReceiptItem[]>([]);

  const showReview = (parsed: ParsedReceiptItem[]) => {
    setItems(parsed);
    setStage('review');
  };

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    setStage('scanning');
    try {
      showReview(await extractImage(file));
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not read that image. Try a clearer photo, or paste the text instead.',
      );
      setStage('input');
    }
  };

  const updateItem = (id: string, patch: Partial<ParsedReceiptItem>) => {
    setItems((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        const next = { ...item, ...patch };
        if (patch.name !== undefined) {
          next.recognized = KNOWN_INGREDIENT_NAMES.includes(normalizeName(patch.name));
        }
        return next;
      }),
    );
  };

  const removeRow = (id: string) => setItems((prev) => prev.filter((item) => item.id !== id));

  const addBlankRow = () =>
    setItems((prev) => [
      ...prev,
      { id: makeId(), rawLine: '', name: '', quantity: 1, recognized: false, include: true },
    ]);

  const includedCount = items.filter((item) => item.include && item.name.trim()).length;

  const handleAdd = () => {
    const inputs = items
      .filter((item) => item.include && item.name.trim())
      .map((item) =>
        createIngredientInput({
          name: normalizeName(item.name),
          quantity: item.quantity,
          unit: '',
          purchaseDate,
          opened: false,
        }),
      );
    onAdd(inputs);
    onClose();
  };

  const footer =
    stage === 'review' ? (
      <div className="receipt__footer">
        <button type="button" className="btn btn--ghost-dark" onClick={() => setStage('input')}>
          Start over
        </button>
        <button
          type="button"
          className="btn btn--primary"
          disabled={includedCount === 0}
          onClick={handleAdd}
        >
          Add {includedCount} {includedCount === 1 ? 'item' : 'items'} to fridge
        </button>
      </div>
    ) : undefined;

  return (
    <Modal title="Scan a receipt" onClose={onClose} footer={footer} size="lg">
      {stage === 'input' && (
        <div className="receipt-input">
          {aiEnabled ? (
            <label className="receipt-drop">
              <input
                type="file"
                accept="image/*"
                capture="environment"
                onChange={(e) => void handleFile(e.target.files?.[0])}
              />
              <span className="receipt-drop__emoji" aria-hidden="true">
                📷
              </span>
              <span className="receipt-drop__title">Take a photo or upload a receipt</span>
              <span className="receipt-drop__hint">
                Read by your Azure <strong>gpt-5.4</strong> vision model. The photo is sent to your
                own endpoint to extract items — it isn&apos;t stored.
              </span>
            </label>
          ) : (
            <p className="receipt-note">
              📷 AI photo reading is off (no Azure endpoint configured). Paste your receipt text or
              try the sample below.
            </p>
          )}

          {error && <p className="receipt__error">{error}</p>}

          <div className="receipt-divider">
            <span>{aiEnabled ? 'or paste the text' : 'paste the text'}</span>
          </div>

          <textarea
            className="receipt-textarea"
            rows={5}
            placeholder="Paste receipt text here…"
            value={pastedText}
            onChange={(e) => setPastedText(e.target.value)}
            aria-label="Receipt text"
          />
          <div className="receipt-input__actions">
            <button
              type="button"
              className="btn btn--ghost-dark"
              onClick={() => showReview(parseReceipt(SAMPLE_RECEIPT_TEXT))}
            >
              Try a sample receipt
            </button>
            <button
              type="button"
              className="btn btn--primary"
              disabled={!pastedText.trim()}
              onClick={() => showReview(parseReceipt(pastedText))}
            >
              Parse text
            </button>
          </div>
        </div>
      )}

      {stage === 'scanning' && (
        <div className="receipt-scanning">
          <p>Reading your receipt with AI…</p>
          <div className="progress progress--indeterminate">
            <div className="progress__bar" />
          </div>
          <span className="receipt-scanning__pct">This usually takes a few seconds.</span>
        </div>
      )}

      {stage === 'review' && (
        <div className="receipt-review">
          <div className="receipt-review__top">
            <p>
              Found <strong>{items.length}</strong> {items.length === 1 ? 'item' : 'items'}. Review,
              edit and confirm.
            </p>
            <label className="receipt-date">
              Purchased
              <input
                type="date"
                value={purchaseDate}
                max={todayISO()}
                onChange={(e) => setPurchaseDate(e.target.value)}
              />
            </label>
          </div>

          {items.length === 0 ? (
            <p className="receipt__error">No ingredients recognized. Add them manually below.</p>
          ) : (
            <ul className="receipt-rows">
              {items.map((item) => (
                <li key={item.id} className="receipt-row">
                  <input
                    type="checkbox"
                    checked={item.include}
                    aria-label={`Include ${item.name || 'item'}`}
                    onChange={(e) => updateItem(item.id, { include: e.target.checked })}
                  />
                  <input
                    className="receipt-row__name"
                    list="receipt-known-names"
                    value={item.name}
                    aria-label="Ingredient name"
                    onChange={(e) => updateItem(item.id, { name: e.target.value })}
                  />
                  <input
                    className="receipt-row__qty"
                    type="number"
                    min={1}
                    value={item.quantity}
                    aria-label="Quantity"
                    onChange={(e) =>
                      updateItem(item.id, { quantity: Math.max(1, Number(e.target.value)) })
                    }
                  />
                  <span
                    className={`receipt-row__flag ${item.recognized ? 'is-known' : 'is-unknown'}`}
                    title={item.recognized ? 'Recognized ingredient' : 'Custom — defaults applied'}
                  >
                    {item.recognized ? 'known' : 'custom'}
                  </span>
                  <button
                    type="button"
                    className="icon-btn"
                    aria-label={`Remove ${item.name || 'row'}`}
                    onClick={() => removeRow(item.id)}
                  >
                    ✕
                  </button>
                </li>
              ))}
            </ul>
          )}

          <button type="button" className="receipt-add-row" onClick={addBlankRow}>
            + Add item manually
          </button>

          <datalist id="receipt-known-names">
            {KNOWN_INGREDIENT_NAMES.map((name) => (
              <option key={name} value={name} />
            ))}
          </datalist>
        </div>
      )}
    </Modal>
  );
}
