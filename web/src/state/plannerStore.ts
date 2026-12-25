/**
 * Vitara planner state — persisted to localStorage (no server, fully offline).
 * Everything is keyed by real calendar date (YYYY-MM-DD), so the plan maps to
 * the actual month. Holds per-day breakfast/snack choices, meal completion,
 * editable nutrition goals, and the grocery budget + price overrides.
 */
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import {
  type DayChoices,
  DEFAULT_BUDGET,
  defaultFruitFor,
  defaultLocationFor,
  type MealLocation,
} from '../data/plan';

export type MealSlot = 'breakfast' | 'lunch' | 'snack' | 'dinner';

interface StoredChoice {
  location?: MealLocation;
  fruitId?: string;
}

interface PlannerState {
  choices: Record<string, StoredChoice>; // dateKey -> choice
  done: Record<string, boolean>; // `${dateKey}:${slot}`
  calorieGoal: number;
  proteinGoal: number;
  budget: number;
  prices: Record<string, number>; // grocery line key -> ₹ override
  purchased: Record<string, boolean>;

  setLocation: (dateKey: string, loc: MealLocation) => void;
  setFruit: (dateKey: string, id: string) => void;
  toggleDone: (dateKey: string, slot: MealSlot) => void;
  setCalorieGoal: (v: number) => void;
  setProteinGoal: (v: number) => void;
  setBudget: (v: number) => void;
  setPrice: (key: string, v: number) => void;
  togglePurchased: (key: string) => void;
  resetPlan: () => void;
}

export const usePlanner = create<PlannerState>()(
  persist(
    (set) => ({
      choices: {},
      done: {},
      calorieGoal: 1600,
      proteinGoal: 100,
      budget: DEFAULT_BUDGET,
      prices: {},
      purchased: {},

      setLocation: (dateKey, loc) =>
        set((s) => ({ choices: { ...s.choices, [dateKey]: { ...s.choices[dateKey], location: loc } } })),
      setFruit: (dateKey, id) =>
        set((s) => ({ choices: { ...s.choices, [dateKey]: { ...s.choices[dateKey], fruitId: id } } })),
      toggleDone: (dateKey, slot) =>
        set((s) => {
          const key = `${dateKey}:${slot}`;
          return { done: { ...s.done, [key]: !s.done[key] } };
        }),
      setCalorieGoal: (v) => set({ calorieGoal: Math.max(0, v) }),
      setProteinGoal: (v) => set({ proteinGoal: Math.max(0, v) }),
      setBudget: (v) => set({ budget: Math.max(0, v) }),
      setPrice: (key, v) => set((s) => ({ prices: { ...s.prices, [key]: Math.max(0, v) } })),
      togglePurchased: (key) => set((s) => ({ purchased: { ...s.purchased, [key]: !s.purchased[key] } })),
      resetPlan: () => set({ choices: {}, done: {} }),
    }),
    { name: 'vitara-planner', version: 2 },
  ),
);

/** Resolve the full choice set for a date, filling in defaults. */
export function resolveChoices(stored: StoredChoice | undefined, date: Date): DayChoices {
  return {
    location: stored?.location ?? defaultLocationFor(date),
    fruitId: stored?.fruitId ?? defaultFruitFor(date),
  };
}
