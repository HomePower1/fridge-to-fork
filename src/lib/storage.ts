import type { CookLogEntry, IngredientInput, ShelfLifeInfo } from '../types';

const STORAGE_KEY = 'fridge-to-fork:state:v2';

// The full persisted state of the app.
export interface FridgeSnapshot {
  inventory: IngredientInput[];
  cookLog: CookLogEntry[];
  // AI-classified ingredients, keyed by normalized name, so re-adds are instant.
  learned: Record<string, ShelfLifeInfo>;
}

// Swappable persistence boundary. The app only ever talks to this interface, so
// the localStorage implementation below can be replaced by an HTTP-backed store
// (e.g. createApiFridgeStore(baseUrl)) without touching any component.
export interface FridgeStore {
  load(): Promise<FridgeSnapshot>;
  save(snapshot: FridgeSnapshot): Promise<void>;
  clear(): Promise<void>;
}

const EMPTY_SNAPSHOT: FridgeSnapshot = { inventory: [], cookLog: [], learned: {} };

function hasLocalStorage(): boolean {
  try {
    return typeof window !== 'undefined' && !!window.localStorage;
  } catch {
    return false;
  }
}

function isValidInput(value: unknown): value is IngredientInput {
  if (typeof value !== 'object' || value === null) return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.id === 'string' &&
    typeof v.name === 'string' &&
    typeof v.purchaseDate === 'string' &&
    typeof v.shelfLifeDays === 'number' &&
    typeof v.opened === 'boolean'
  );
}

function isValidCookEntry(value: unknown): value is CookLogEntry {
  if (typeof value !== 'object' || value === null) return false;
  const v = value as Record<string, unknown>;
  return typeof v.id === 'string' && typeof v.recipeId === 'string';
}

function parseLearned(value: unknown): Record<string, ShelfLifeInfo> {
  if (typeof value !== 'object' || value === null) return {};
  const result: Record<string, ShelfLifeInfo> = {};
  for (const [key, entry] of Object.entries(value as Record<string, unknown>)) {
    if (typeof entry !== 'object' || entry === null) continue;
    const e = entry as Record<string, unknown>;
    if (typeof e.category === 'string' && typeof e.shelfLifeDays === 'number') {
      result[key] = entry as ShelfLifeInfo;
    }
  }
  return result;
}

function parseSnapshot(raw: string | null): FridgeSnapshot {
  if (!raw) return EMPTY_SNAPSHOT;
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (typeof parsed !== 'object' || parsed === null) return EMPTY_SNAPSHOT;
    const data = parsed as Record<string, unknown>;
    const inventory = Array.isArray(data.inventory) ? data.inventory.filter(isValidInput) : [];
    const cookLog = Array.isArray(data.cookLog) ? data.cookLog.filter(isValidCookEntry) : [];
    const learned = parseLearned(data.learned);
    return { inventory, cookLog, learned };
  } catch {
    return EMPTY_SNAPSHOT;
  }
}

// localStorage-backed store. Reads/writes are synchronous under the hood but the
// async signatures keep the interface ready for a networked backend.
export function createLocalFridgeStore(): FridgeStore {
  return {
    async load() {
      if (!hasLocalStorage()) return EMPTY_SNAPSHOT;
      try {
        return parseSnapshot(window.localStorage.getItem(STORAGE_KEY));
      } catch {
        return EMPTY_SNAPSHOT;
      }
    },
    async save(snapshot) {
      if (!hasLocalStorage()) return;
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
      } catch {
        // best-effort; ignore quota/serialization errors
      }
    },
    async clear() {
      if (!hasLocalStorage()) return;
      try {
        window.localStorage.removeItem(STORAGE_KEY);
      } catch {
        // ignore
      }
    },
  };
}
