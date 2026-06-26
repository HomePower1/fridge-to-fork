interface HeaderProps {
  onLoadDemo: () => void;
  onScanReceipt: () => void;
  onReset: () => void;
  hasItems: boolean;
  aiEnabled: boolean;
}

export function Header({ onLoadDemo, onScanReceipt, onReset, hasItems, aiEnabled }: HeaderProps) {
  return (
    <header className="hero">
      <div className="hero__inner">
        <div className="hero__brand">
          <span className="hero__logo" aria-hidden="true">
            🥬➜🍴
          </span>
          <div>
            <div className="hero__title-row">
              <h1 className="hero__title">Fridge-to-Fork</h1>
              {aiEnabled && (
                <span className="hero__ai-pill" title="Connected to your Azure gpt-5.4 model">
                  ✨ AI on
                </span>
              )}
            </div>
            <p className="hero__subtitle">
              Turn groceries into meals before they become waste.
            </p>
          </div>
        </div>

        <div className="hero__actions">
          <button type="button" className="btn btn--primary" onClick={onLoadDemo}>
            Load Demo Fridge
          </button>
          <button type="button" className="btn btn--ghost" onClick={onScanReceipt}>
            📷 Scan Receipt
          </button>
          <button
            type="button"
            className="btn btn--ghost"
            onClick={onReset}
            disabled={!hasItems}
          >
            Reset Inventory
          </button>
        </div>
      </div>
    </header>
  );
}
