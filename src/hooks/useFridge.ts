import { useCallback, useEffect, useMemo, useState } from 'react';
import type { CookLogEntry, IngredientInput, InventoryItem, ShelfLifeInfo } from '../types';
import { enrichInventory } from '../lib/freshness';
import { createDemoInventory } from '../lib/sampleData';
import { applyConsumption, type Consumption } from '../lib/cook';
import { createLocalFridgeStore, type FridgeSnapshot, type FridgeStore } from '../lib/storage';
import { makeId } from '../lib/id';

const defaultStore = createLocalFridgeStore();
const MAX_COOK_LOG = 50;

export interface UseFridgeResult {
  items: InventoryItem[];
  rawItems: IngredientInput[];
  cookLog: CookLogEntry[];
  learned: Record<string, ShelfLifeInfo>;
  loaded: boolean;
  isEmpty: boolean;
  addItem: (input: IngredientInput) => void;
  addItems: (inputs: IngredientInput[]) => void;
  updateItem: (id: string, patch: Partial<IngredientInput>) => void;
  removeItem: (id: string) => void;
  reset: () => void;
  loadDemo: () => void;
  cookRecipe: (consumption: Consumption, summary: Omit<CookLogEntry, 'id' | 'cookedAt'>) => void;
  learnIngredient: (name: string, info: ShelfLifeInfo) => void;
  snapshot: () => FridgeSnapshot;
  restore: (snapshot: FridgeSnapshot) => void;
}

// Owns inventory + cook history + learned classifications, persisting through
// the swappable FridgeStore.
export function useFridge(store: FridgeStore = defaultStore): UseFridgeResult {
  const [rawItems, setRawItems] = useState<IngredientInput[]>([]);
  const [cookLog, setCookLog] = useState<CookLogEntry[]>([]);
  const [learned, setLearned] = useState<Record<string, ShelfLifeInfo>>({});
  const [loaded, setLoaded] = useState(false);

  // Hydrate once from the store.
  useEffect(() => {
    let cancelled = false;
    void store.load().then((snapshot) => {
      if (cancelled) return;
      setRawItems(snapshot.inventory);
      setCookLog(snapshot.cookLog);
      setLearned(snapshot.learned);
      setLoaded(true);
    });
    return () => {
      cancelled = true;
    };
  }, [store]);

  // Persist on change — but only after the initial load to avoid clobbering it.
  useEffect(() => {
    if (!loaded) return;
    void store.save({ inventory: rawItems, cookLog, learned });
  }, [rawItems, cookLog, learned, loaded, store]);

  const items = useMemo(() => enrichInventory(rawItems, new Date()), [rawItems]);

  const addItem = useCallback((input: IngredientInput) => {
    setRawItems((prev) => [input, ...prev]);
  }, []);

  const addItems = useCallback((inputs: IngredientInput[]) => {
    if (inputs.length === 0) return;
    setRawItems((prev) => [...inputs, ...prev]);
  }, []);

  const updateItem = useCallback((id: string, patch: Partial<IngredientInput>) => {
    setRawItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...patch, id: item.id } : item)),
    );
  }, []);

  const removeItem = useCallback((id: string) => {
    setRawItems((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const reset = useCallback(() => {
    setRawItems([]);
    setCookLog([]);
  }, []);

  const loadDemo = useCallback(() => {
    setRawItems(createDemoInventory());
    setCookLog([]);
  }, []);

  const cookRecipe = useCallback(
    (consumption: Consumption, summary: Omit<CookLogEntry, 'id' | 'cookedAt'>) => {
      setRawItems((prev) => applyConsumption(prev, consumption));
      setCookLog((prev) =>
        [
          { ...summary, id: makeId(), cookedAt: new Date().toISOString() },
          ...prev,
        ].slice(0, MAX_COOK_LOG),
      );
    },
    [],
  );

  const snapshot = useCallback(
    (): FridgeSnapshot => ({ inventory: rawItems, cookLog, learned }),
    [rawItems, cookLog, learned],
  );

  const restore = useCallback((snap: FridgeSnapshot) => {
    setRawItems(snap.inventory);
    setCookLog(snap.cookLog);
    setLearned(snap.learned);
  }, []);

  const learnIngredient = useCallback((name: string, info: ShelfLifeInfo) => {
    setLearned((prev) => ({ ...prev, [name]: info }));
  }, []);

  return {
    items,
    rawItems,
    cookLog,
    learned,
    loaded,
    isEmpty: rawItems.length === 0,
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
  };
}
