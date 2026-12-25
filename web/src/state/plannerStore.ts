/**
 * Vitara planner state — persisted to localStorage (no server, fully offline).
 * Holds plan start date, per-day breakfast/snack choices, meal completion,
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

function mostRecentMondayISO(): string {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  const diff = (d.getDay() + 6) % 7; // days since Monday
  d.setDate(d.getDate() - diff);
  return d.toISOString();
}

export type MealSlot = 'breakfast' | 'lunch' | 'snack' | 'dinner';

interface StoredChoice {
  location?: MealLocation;
  fruitId?: string;
}

interface PlannerState {
  startISO: string;
  choices: Record<number, StoredChoice>;
  done: Record<string, boolean>; // `${dayIndex}:${slot}`
  calorieGoal: number;
  proteinGoal: number;
  budget: number;
  prices: Record<string, number>; // grocery line key -> ₹ override
  purchased: Record<string, boolean>;

  setStartDate: (iso: string) => void;
  setLocation: (dayIndex: number, loc: MealLocation) => void;
  setFruit: (dayIndex: number, id: string) => void;
  toggleDone: (dayIndex: number, slot: MealSlot) => void;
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
      startISO: mostRecentMondayISO(),
      choices: {},
      done: {},
      calorieGoal: 1600,
      proteinGoal: 100,
      budget: DEFAULT_BUDGET,
      prices: {},
      purchased: {},

      setStartDate: (iso) => set({ startISO: iso }),
      setLocation: (dayIndex, loc) =>
        set((s) => ({ choices: { ...s.choices, [dayIndex]: { ...s.choices[dayIndex], location: loc } } })),
      setFruit: (dayIndex, id) =>
        set((s) => ({ choices: { ...s.choices, [dayIndex]: { ...s.choices[dayIndex], fruitId: id } } })),
      toggleDone: (dayIndex, slot) =>
        set((s) => {
          const key = `${dayIndex}:${slot}`;
          return { done: { ...s.done, [key]: !s.done[key] } };
        }),
      setCalorieGoal: (v) => set({ calorieGoal: Math.max(0, v) }),
      setProteinGoal: (v) => set({ proteinGoal: Math.max(0, v) }),
      setBudget: (v) => set({ budget: Math.max(0, v) }),
      setPrice: (key, v) => set((s) => ({ prices: { ...s.prices, [key]: Math.max(0, v) } })),
      togglePurchased: (key) => set((s) => ({ purchased: { ...s.purchased, [key]: !s.purchased[key] } })),
      resetPlan: () => set({ choices: {}, done: {}, startISO: mostRecentMondayISO() }),
    }),
    { name: 'vitara-planner' },
  ),
);

/** Resolve the full choice set for a day, filling in defaults. */
export function resolveChoices(
  stored: StoredChoice | undefined,
  dayIndex: number,
  startISO: string,
): DayChoices {
  return {
    location: stored?.location ?? defaultLocationFor(startISO, dayIndex),
    fruitId: stored?.fruitId ?? defaultFruitFor(dayIndex),
  };
}
