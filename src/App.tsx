import { useEffect, useMemo, useState } from 'react';
import './App.css';
import type { CookLogEntry, IngredientInput, InventoryItem, RankedRecipe, ShelfLifeInfo } from './types';
import { Header } from './components/Header';
import { ExpiryBanner } from './components/ExpiryBanner';
import { AddIngredientForm } from './components/AddIngredientForm';
import { ImpactTracker } from './components/ImpactTracker';
import { InventoryDashboard } from './components/InventoryDashboard';
import { RecommendedMeals } from './components/RecommendedMeals';
import { AiRecipes } from './components/AiRecipes';
import { ShoppingList } from './components/ShoppingList';
import { CookConfirmModal } from './components/CookConfirmModal';
import { EditIngredientModal } from './components/EditIngredientModal';
import { ReceiptScanner } from './components/ReceiptScanner';
import { Toast } from './components/Toast';
import { Disclaimer } from './components/Disclaimer';
import { useFridge } from './hooks/useFridge';
import { rankRecipes } from './lib/recommend';
import { computeImpact } from './lib/impact';
import { summarizeCookLog, type Consumption } from './lib/cook';
import { getAiStatus, classifyIngredient } from './lib/ai';
import { lookupShelfLife } from './data/shelfLife';
import { shelfLifeToPatch } from './lib/ingredient';
import { formatMoney, titleCase } from './lib/format';

const MAX_RECIPES = 6;

interface ToastState {
  message: string;
  actionLabel?: string;
  onAction?: () => void;
}

function App() {
  const {
    items,
    cookLog,
    learned,
    isEmpty,
    addItem,
    addItems,
    updateItem,
    removeItem,
    reset,
    loadDemo,
    cookRecipe,
    learnIngredient,
    snapshot,
    restore,
  } = useFridge();

  const [showMeals, setShowMeals] = useState(false);
  const [cookingRecipe, setCookingRecipe] = useState<RankedRecipe | null>(null);
  const [editingItem, setEditingItem] = useState<InventoryItem | null>(null);
  const [showReceipt, setShowReceipt] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);
  const [aiEnabled, setAiEnabled] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void getAiStatus().then((enabled) => {
      if (!cancelled) setAiEnabled(enabled);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const ranked = useMemo(() => rankRecipes(items), [items]);
  const displayed = useMemo(() => ranked.slice(0, MAX_RECIPES), [ranked]);
  const impact = useMemo(() => computeImpact(items, displayed), [items, displayed]);
  const cooked = useMemo(() => summarizeCookLog(cookLog), [cookLog]);

  // Re-key the expiry banner on the set of urgent items so it reappears when
  // the urgent set changes even after a previous dismissal.
  const urgentSignature = useMemo(
    () =>
      items
        .filter((item) => item.status === 'use-today' || item.status === 'use-soon')
        .map((item) => item.id)
        .sort()
        .join('|'),
    [items],
  );

  const handleLoadDemo = () => {
    loadDemo();
    setShowMeals(true);
  };

  const scrollToMeals = () => {
    setShowMeals(true);
    window.setTimeout(() => {
      const el = document.getElementById('recommended-meals');
      if (el && typeof el.scrollIntoView === 'function') {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 0);
  };

  // For items that fell back to the "Other" default, fill in a real category &
  // shelf life — from the learned cache instantly, otherwise via the AI model.
  // Anything the model can't place stays "Other" as a safe backup.
  const classifyUnknowns = async (inputs: IngredientInput[], notify: boolean) => {
    const seen = new Map<string, ShelfLifeInfo | null>();
    for (const input of inputs) {
      const name = input.name;
      if (lookupShelfLife(name)) continue; // already a known ingredient
      const cached = learned[name];
      if (cached) {
        updateItem(input.id, shelfLifeToPatch(cached));
        continue;
      }
      if (!aiEnabled) continue; // leave as "Other"
      if (seen.has(name)) {
        const info = seen.get(name) ?? null;
        if (info) updateItem(input.id, shelfLifeToPatch(info));
        continue;
      }
      const info = await classifyIngredient(name);
      seen.set(name, info);
      if (info) {
        updateItem(input.id, shelfLifeToPatch(info));
        learnIngredient(name, info);
        if (notify) setToast({ message: `Classified ${titleCase(name)} as ${info.category} ✨` });
      }
    }
  };

  const handleAddItem = (input: IngredientInput) => {
    addItem(input);
    void classifyUnknowns([input], true);
  };

  const handleReceiptAdd = (inputs: IngredientInput[]) => {
    addItems(inputs);
    setShowMeals(true);
    setToast({
      message: `Added ${inputs.length} ${inputs.length === 1 ? 'item' : 'items'} from your receipt.`,
    });
    void classifyUnknowns(inputs, false);
  };

  const handleReset = () => {
    const previous = snapshot();
    reset();
    setShowMeals(false);
    setToast({
      message: 'Inventory cleared.',
      actionLabel: 'Undo',
      onAction: () => {
        restore(previous);
        if (previous.inventory.length > 0) setShowMeals(true);
      },
    });
  };

  const handleRemove = (id: string) => {
    const item = items.find((entry) => entry.id === id);
    const previous = snapshot();
    removeItem(id);
    setToast({
      message: `Removed ${titleCase(item?.name ?? 'item')}.`,
      actionLabel: 'Undo',
      onAction: () => restore(previous),
    });
  };

  const handleConfirmCook = (
    consumption: Consumption,
    summary: Omit<CookLogEntry, 'id' | 'cookedAt'>,
  ) => {
    const previous = snapshot();
    cookRecipe(consumption, summary);
    setCookingRecipe(null);
    const saved =
      summary.dollarsRescued > 0 ? ` and rescued ${formatMoney(summary.dollarsRescued)} of food` : '';
    setToast({
      message: `Cooked ${summary.recipeName}${saved}! 🎉`,
      actionLabel: 'Undo',
      onAction: () => restore(previous),
    });
  };

  return (
    <div className="app">
      <Header
        onLoadDemo={handleLoadDemo}
        onScanReceipt={() => setShowReceipt(true)}
        onReset={handleReset}
        hasItems={!isEmpty}
        aiEnabled={aiEnabled}
      />
      <main className="app__main">
        <ExpiryBanner key={urgentSignature} items={items} onSeeMeals={scrollToMeals} />
        <AddIngredientForm onAdd={handleAddItem} />
        <ImpactTracker impact={impact} cooked={cooked} />
        <InventoryDashboard
          items={items}
          onRemove={handleRemove}
          onEdit={setEditingItem}
          onLoadDemo={handleLoadDemo}
        />
        <RecommendedMeals
          ranked={ranked}
          showMeals={showMeals}
          onGenerate={() => setShowMeals(true)}
          onCook={setCookingRecipe}
          hasItems={!isEmpty}
          maxResults={MAX_RECIPES}
        />
        {aiEnabled && <AiRecipes items={items} hasItems={!isEmpty} onCook={setCookingRecipe} />}
        {showMeals && displayed.length > 0 && <ShoppingList ranked={displayed} />}
        <Disclaimer aiEnabled={aiEnabled} />
      </main>

      {cookingRecipe && (
        <CookConfirmModal
          ranked={cookingRecipe}
          inventory={items}
          onConfirm={handleConfirmCook}
          onClose={() => setCookingRecipe(null)}
        />
      )}

      {editingItem && (
        <EditIngredientModal
          item={editingItem}
          onSave={updateItem}
          onClose={() => setEditingItem(null)}
        />
      )}

      {showReceipt && (
        <ReceiptScanner
          aiEnabled={aiEnabled}
          onAdd={handleReceiptAdd}
          onClose={() => setShowReceipt(false)}
        />
      )}

      {toast && (
        <Toast
          message={toast.message}
          actionLabel={toast.actionLabel}
          onAction={toast.onAction}
          onDismiss={() => setToast(null)}
        />
      )}
    </div>
  );
}

export default App;
