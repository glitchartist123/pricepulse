import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { BasketItem, Mode, Priority } from './types';

export interface RecentSearch {
  query: string;
  mode: Mode;
  at: string;
  resultCount: number;
}

export interface SavedBasket {
  id: string;
  name: string;
  items: BasketItem[];
  mode: Mode;
  budget: number | null;
  at: string;
}

export interface SavingEvent {
  id: string;
  label: string;
  saved: number;
  at: string;
  detail: string;
}

export interface WatchItem {
  productId: string;
  name: string;
  variant: string;
  lastPrice: number | null;
  retailer: string;
  at: string;
}

interface State {
  mode: Mode;
  demo: boolean;
  pin: string | null;
  budget: number | null;
  priority: Priority;
  basket: BasketItem[];
  recentSearches: RecentSearch[];
  savedBaskets: SavedBasket[];
  savings: SavingEvent[];
  comparisons: number;
  favourites: string[];
  watched: WatchItem[];
  profile: { name: string; email: string } | null;
}

const DEFAULT: State = {
  mode: 'quick',
  demo: false,
  pin: null,
  budget: null,
  priority: 'balanced',
  basket: [],
  recentSearches: [],
  savedBaskets: [],
  savings: [],
  comparisons: 0,
  favourites: [],
  watched: [],
  profile: null,
};

const KEY = 'pricepulse.v1';

const load = (): State => {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return DEFAULT;
    const parsed = JSON.parse(raw) as Partial<State>;
    // One real catalogue: live store prices. Older saves may still say "ecommerce".
    return { ...DEFAULT, ...parsed, mode: 'quick' };
  } catch {
    return DEFAULT;
  }
};

interface Ctx extends State {
  setMode: (m: Mode) => void;
  setDemo: (v: boolean) => void;
  setPin: (p: string | null) => void;
  setBudget: (b: number | null) => void;
  setPriority: (p: Priority) => void;
  addItem: (productId: string, qty?: number) => void;
  setQty: (productId: string, qty: number) => void;
  removeItem: (productId: string) => void;
  clearBasket: () => void;
  addSearch: (s: RecentSearch) => void;
  saveBasket: (name: string) => void;
  deleteBasket: (id: string) => void;
  loadBasket: (id: string) => void;
  recordSaving: (e: Omit<SavingEvent, 'id' | 'at'>) => void;
  recordComparison: () => void;
  toggleFavourite: (id: string) => void;
  toggleWatch: (w: Omit<WatchItem, 'at'>) => void;
  setProfile: (p: { name: string; email: string } | null) => void;
}

const AppCtx = createContext<Ctx | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>(load);

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch {
      /* storage full or blocked — the app keeps working in memory */
    }
  }, [state]);

  const value = useMemo<Ctx>(() => {
    const patch = (p: Partial<State>) => setState((s) => ({ ...s, ...p }));
    return {
      ...state,
      setMode: (mode) => patch({ mode }),
      setDemo: (demo) => patch({ demo }),
      setPin: (pin) => patch({ pin }),
      setBudget: (budget) => patch({ budget }),
      setPriority: (priority) => patch({ priority }),
      addItem: (productId, qty = 1) =>
        setState((s) => {
          const existing = s.basket.find((b) => b.productId === productId);
          const basket = existing
            ? s.basket.map((b) => (b.productId === productId ? { ...b, qty: Math.min(20, b.qty + qty) } : b))
            : [...s.basket, { productId, qty }];
          return { ...s, basket };
        }),
      setQty: (productId, qty) =>
        setState((s) => ({
          ...s,
          basket: qty <= 0 ? s.basket.filter((b) => b.productId !== productId) : s.basket.map((b) => (b.productId === productId ? { ...b, qty: Math.min(20, qty) } : b)),
        })),
      removeItem: (productId) => setState((s) => ({ ...s, basket: s.basket.filter((b) => b.productId !== productId) })),
      clearBasket: () => patch({ basket: [] }),
      addSearch: (s0) =>
        setState((s) => ({
          ...s,
          recentSearches: [s0, ...s.recentSearches.filter((x) => x.query.toLowerCase() !== s0.query.toLowerCase())].slice(0, 12),
        })),
      saveBasket: (name) =>
        setState((s) => ({
          ...s,
          savedBaskets: [
            { id: `b${Date.now()}`, name, items: s.basket, mode: s.mode, budget: s.budget, at: new Date().toISOString() },
            ...s.savedBaskets,
          ].slice(0, 20),
        })),
      deleteBasket: (id) => setState((s) => ({ ...s, savedBaskets: s.savedBaskets.filter((b) => b.id !== id) })),
      loadBasket: (id) =>
        setState((s) => {
          const b = s.savedBaskets.find((x) => x.id === id);
          return b ? { ...s, basket: b.items, mode: b.mode, budget: b.budget } : s;
        }),
      recordSaving: (e) =>
        setState((s) => ({
          ...s,
          savings: [{ ...e, id: `s${Date.now()}`, at: new Date().toISOString() }, ...s.savings].slice(0, 60),
        })),
      recordComparison: () => setState((s) => ({ ...s, comparisons: s.comparisons + 1 })),
      toggleFavourite: (id) =>
        setState((s) => ({
          ...s,
          favourites: s.favourites.includes(id) ? s.favourites.filter((f) => f !== id) : [...s.favourites, id],
        })),
      toggleWatch: (w) =>
        setState((s) => ({
          ...s,
          watched: s.watched.some((x) => x.productId === w.productId)
            ? s.watched.filter((x) => x.productId !== w.productId)
            : [{ ...w, at: new Date().toISOString() }, ...s.watched].slice(0, 30),
        })),
      setProfile: (profile) => patch({ profile }),
    };
  }, [state]);

  return <AppCtx.Provider value={value}>{children}</AppCtx.Provider>;
}

export function useApp(): Ctx {
  const ctx = useContext(AppCtx);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}

export const totalSavings = (savings: SavingEvent[]) => savings.reduce((sum, s) => sum + s.saved, 0);
