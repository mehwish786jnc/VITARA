/**
 * Vitara — 30-day plan engine.
 *
 * Pure functions that turn (plan start date + the user's breakfast/snack
 * choices) into day plans, nutrition totals and a monthly grocery list.
 * All quantities trace back to the recipe ingredient data.
 */
import {
  getRecipe,
  type GroceryCategory,
  type Nutrition,
  RECIPES,
  SNACK_FRUIT_OPTIONS,
} from './recipes';

export type { Nutrition } from './recipes';

// ---------------------------------------------------------------------------
// Calendar-month helpers — the plan is anchored to real calendar months.
// ---------------------------------------------------------------------------

export function daysInMonth(year: number, month: number): number {
  return new Date(year, month + 1, 0).getDate();
}

/** First day (local midnight) of the month that `date` falls in. */
export function monthAnchor(date: Date = new Date()): Date {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

/** Shift a month anchor by whole months (keeps day = 1). */
export function addMonths(anchor: Date, delta: number): Date {
  return new Date(anchor.getFullYear(), anchor.getMonth() + delta, 1);
}

/** Every real date (local midnight) in the anchor's month, 1 → last day. */
export function monthDates(anchor: Date): Date[] {
  const n = daysInMonth(anchor.getFullYear(), anchor.getMonth());
  return Array.from({ length: n }, (_, i) => new Date(anchor.getFullYear(), anchor.getMonth(), i + 1));
}

/** Stable per-date storage key, e.g. "2026-12-21". */
export function dateKey(date: Date): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${p(date.getMonth() + 1)}-${p(date.getDate())}`;
}

export function isSameDay(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

export interface WeekMenu {
  index: number;
  label: string;
  dal: string; // recipe id
  vegetable: string; // recipe id
}

/** Week menus. Days 29–30 continue Week 4 (per spec). */
export const WEEK_MENUS: WeekMenu[] = [
  { index: 0, label: 'Week 1', dal: 'tomato-dal', vegetable: 'beans-poriyal' },
  { index: 1, label: 'Week 2', dal: 'palak-dal', vegetable: 'carrot-poriyal' },
  { index: 2, label: 'Week 3', dal: 'lauki-dal', vegetable: 'cabbage-poriyal' },
  { index: 3, label: 'Week 4', dal: 'tomato-dal', vegetable: 'bottlegourd-poriyal' },
];

/** Fixed weekly protein schedule, keyed by JS weekday (0 = Sunday). */
export const PROTEIN_BY_WEEKDAY: Record<number, { recipe: string; label: string }> = {
  1: { recipe: 'chicken-dry-spicy', label: 'Chicken · 150 g' }, // Monday
  2: { recipe: 'eggs-boiled', label: 'Eggs · 2 whole' }, // Tuesday
  3: { recipe: 'bangda-masala', label: 'Bangda · 1 fish' }, // Wednesday
  4: { recipe: 'eggs-pepper', label: 'Eggs · 2 whole' }, // Thursday
  5: { recipe: 'chicken-roast', label: 'Chicken · 150 g' }, // Friday
  6: { recipe: 'egg-bhurji', label: 'Eggs · 2 whole' }, // Saturday
  0: { recipe: 'roopchand-masala', label: 'Roopchand · 1 piece' }, // Sunday
};

export const WEEKDAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export interface MealItem {
  recipeId: string;
  servings: number;
  note?: string;
}

export type MealLocation = 'home' | 'office';

export interface DayPlan {
  dateKey: string;
  date: Date;
  weekday: number;
  week: WeekMenu;
  location: MealLocation;
  breakfast: MealItem;
  lunch: MealItem[];
  snack: MealItem[];
  dinner: MealItem[];
}

/** Weekly dal + vegetable for a date, by week of its month (1–7 → week 1, 8–14 → week 2, …). */
export function weekOfMonth(date: Date): WeekMenu {
  const idx = Math.min(Math.floor((date.getDate() - 1) / 7), WEEK_MENUS.length - 1);
  return WEEK_MENUS[idx];
}

export interface DayChoices {
  location: MealLocation;
  fruitId: string;
}

export function defaultFruitFor(date: Date): string {
  return SNACK_FRUIT_OPTIONS[(date.getDate() - 1) % SNACK_FRUIT_OPTIONS.length];
}

/** Office on weekdays (Mon–Fri), home on weekends — editable per day. */
export function defaultLocationFor(date: Date): MealLocation {
  const wd = date.getDay();
  return wd >= 1 && wd <= 5 ? 'office' : 'home';
}

export function buildDayPlan(date: Date, choices: DayChoices): DayPlan {
  const weekday = date.getDay();
  const week = weekOfMonth(date);
  const protein = PROTEIN_BY_WEEKDAY[weekday];
  const atHome = choices.location === 'home';

  // Breakfast rule: home → whey (30 g protein); office → idli + sambar.
  // Evening snack rule: home → fresh fruit; office → the whey shake (moved
  // off breakfast). Never both whey and idli on the same day.
  const breakfast: MealItem = atHome
    ? { recipeId: 'bf-whey', servings: 1, note: 'Home · 30 g protein' }
    : { recipeId: 'bf-idli-sambar', servings: 1, note: 'Office breakfast' };

  const snack: MealItem[] = atHome
    ? [{ recipeId: choices.fruitId, servings: 1, note: 'Home · fresh fruit' }]
    : [{ recipeId: 'bf-whey', servings: 1, note: 'Office · whey (30 g protein)' }];

  return {
    dateKey: dateKey(date),
    date,
    weekday,
    week,
    location: choices.location,
    breakfast,
    lunch: [
      { recipeId: 'white-rice', servings: 1, note: 'Lunch · white rice' },
      { recipeId: week.dal, servings: 1, note: 'Weekly dal' },
      { recipeId: week.vegetable, servings: 1, note: 'Weekly vegetable' },
      { recipeId: protein.recipe, servings: 1, note: protein.label },
    ],
    snack,
    dinner: [
      { recipeId: 'wheat-roti', servings: 1, note: '2 small rotis' },
      { recipeId: week.dal, servings: 1, note: 'Weekly dal' },
      { recipeId: week.vegetable, servings: 1, note: 'Weekly vegetable' },
      { recipeId: 'curd', servings: 1, note: 'Plain curd' },
    ],
  };
}

const ZERO: Nutrition = { calories: 0, protein: 0, carbs: 0, fat: 0, fibre: 0 };

export function addNutrition(a: Nutrition, b: Nutrition, mult = 1): Nutrition {
  return {
    calories: a.calories + b.calories * mult,
    protein: a.protein + b.protein * mult,
    carbs: a.carbs + b.carbs * mult,
    fat: a.fat + b.fat * mult,
    fibre: a.fibre + b.fibre * mult,
  };
}

export function mealNutrition(items: MealItem[]): Nutrition {
  return items.reduce((acc, it) => addNutrition(acc, getRecipe(it.recipeId).nutrition, it.servings), { ...ZERO });
}

export interface DayNutrition {
  breakfast: Nutrition;
  lunch: Nutrition;
  snack: Nutrition;
  dinner: Nutrition;
  total: Nutrition;
}

export function dayNutrition(plan: DayPlan): DayNutrition {
  const breakfast = mealNutrition([plan.breakfast]);
  const lunch = mealNutrition(plan.lunch);
  const snack = mealNutrition(plan.snack);
  const dinner = mealNutrition(plan.dinner);
  return {
    breakfast,
    lunch,
    snack,
    dinner,
    total: [lunch, snack, dinner].reduce((a, b) => addNutrition(a, b), { ...breakfast }),
  };
}

export function roundNutrition(n: Nutrition): Nutrition {
  return {
    calories: Math.round(n.calories),
    protein: Math.round(n.protein),
    carbs: Math.round(n.carbs),
    fat: Math.round(n.fat),
    fibre: Math.round(n.fibre),
  };
}

// ---------------------------------------------------------------------------
// Grocery + budget
// ---------------------------------------------------------------------------

export interface GroceryLine {
  key: string;
  item: string;
  group: GroceryCategory;
  /** monthly quantity in base units: g, ml, piece or tsp */
  qty: number;
  unit: 'g' | 'ml' | 'piece' | 'tsp' | 'to taste';
  quantityLabel: string;
  /** rough default estimated cost in ₹ for the whole monthly quantity */
  estCost: number;
}

/** Rough editable price estimates. Users should adjust to their local market. */
const RATE_PER_KG: Record<string, number> = {
  'Chicken (boneless/curry cut)': 240,
  'Chicken (curry cut)': 240,
  'Toor dal (dry)': 130,
  'Roasted chana': 90,
  'Sambar (toor dal + veg)': 60,
  'White rice (raw)': 60,
  'Whole-wheat atta': 48,
  'Plain curd': 70,
  'Whey protein': 2000,
  Tomato: 40,
  Onion: 35,
  Spinach: 50,
  'Spinach (palak)': 50,
  Carrot: 50,
  Cabbage: 30,
  'Bottle gourd (lauki)': 40,
  'French beans': 70,
  Garlic: 200,
  Papaya: 40,
  'Grated coconut (optional)': 150,
};
const RATE_PER_PIECE: Record<string, number> = {
  Eggs: 7,
  'Bangda (mackerel), whole medium': 25,
  'Roopchand steak/piece, medium': 60,
  Idli: 6,
  'Green chilli': 0.5,
  Guava: 15,
  Apple: 25,
  Orange: 12,
};
const SPICE_RATE_PER_TSP = 1.2; // lump estimate for ground spices

function labelQty(qty: number, unit: GroceryLine['unit']): string {
  if (unit === 'to taste') return 'as needed';
  if (unit === 'piece') return `${Math.ceil(qty)} pcs`;
  if (unit === 'tsp') return `≈${Math.round(qty)} tsp`;
  if (unit === 'ml') return qty >= 1000 ? `${(qty / 1000).toFixed(1)} L` : `${Math.round(qty)} ml`;
  return qty >= 1000 ? `${(qty / 1000).toFixed(2)} kg` : `${Math.round(qty)} g`;
}

function estimateCost(item: string, qty: number, unit: GroceryLine['unit'], group: GroceryCategory): number {
  if (unit === 'g') return Math.round(((RATE_PER_KG[item] ?? (group === 'vegetables' ? 45 : 100)) * qty) / 1000);
  if (unit === 'ml') return Math.round(((RATE_PER_KG[item] ?? 60) * qty) / 1000);
  if (unit === 'piece') return Math.round((RATE_PER_PIECE[item] ?? 10) * Math.ceil(qty));
  if (unit === 'tsp') return Math.round(SPICE_RATE_PER_TSP * qty);
  return 0;
}

export const DEFAULT_BUDGET = 3000;

export const GROCERY_GROUP_ORDER: GroceryCategory[] = [
  'protein',
  'grains',
  'pulses',
  'dairy',
  'vegetables',
  'fruits',
  'spices',
];

export const GROCERY_GROUP_LABEL: Record<GroceryCategory, string> = {
  protein: 'Protein',
  grains: 'Grains',
  pulses: 'Pulses',
  dairy: 'Dairy',
  vegetables: 'Vegetables',
  fruits: 'Fruits',
  spices: 'Spices & seasonings',
};

/**
 * Build the month's grocery list by walking every date in the month with the
 * user's actual breakfast/snack choices, summing ingredient quantities.
 */
export function buildGroceryList(dates: Date[], choicesFor: (date: Date) => DayChoices): GroceryLine[] {
  const acc = new Map<string, GroceryLine>();

  const addItems = (items: MealItem[]) => {
    for (const mi of items) {
      const recipe = getRecipe(mi.recipeId);
      for (const ing of recipe.ingredients) {
        const key = `${ing.item}__${ing.unit}`;
        const existing = acc.get(key);
        const addQty = ing.perServing * mi.servings;
        if (existing) {
          existing.qty += addQty;
        } else {
          acc.set(key, {
            key,
            item: ing.item,
            group: ing.group,
            qty: addQty,
            unit: ing.unit,
            quantityLabel: '',
            estCost: 0,
          });
        }
      }
    }
  };

  for (const date of dates) {
    const plan = buildDayPlan(date, choicesFor(date));
    addItems([plan.breakfast]);
    addItems(plan.lunch);
    addItems(plan.snack);
    addItems(plan.dinner);
  }

  const lines = [...acc.values()];
  for (const line of lines) {
    line.quantityLabel = labelQty(line.qty, line.unit);
    line.estCost = estimateCost(line.item, line.qty, line.unit, line.group);
  }
  lines.sort((a, b) => {
    const ga = GROCERY_GROUP_ORDER.indexOf(a.group);
    const gb = GROCERY_GROUP_ORDER.indexOf(b.group);
    return ga - gb || b.estCost - a.estCost || a.item.localeCompare(b.item);
  });
  return lines;
}

/** Protein tally for a set of dates, straight from the weekday schedule. */
export function proteinTally(dates: Date[]): { label: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const date of dates) {
    const p = PROTEIN_BY_WEEKDAY[date.getDay()];
    counts.set(p.label, (counts.get(p.label) ?? 0) + 1);
  }
  return [...counts.entries()].map(([label, count]) => ({ label, count }));
}

export const ALL_RECIPES = RECIPES;
