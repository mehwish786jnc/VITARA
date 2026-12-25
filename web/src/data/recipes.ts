/**
 * Vitara — recipe book (oil-free Indian home cooking).
 *
 * Every recipe here is oil-free. Protein dishes are DRY (no curry/gravy).
 * Nutrition values are reasonable home-cook ESTIMATES per single serving,
 * not lab measurements. Macros are grams. Calories are kcal.
 *
 * Ingredient quantities are per SINGLE serving; the planner multiplies them to
 * build 7-day batches and the monthly grocery list.
 */

export type MealCategory =
  | 'dal'
  | 'vegetable'
  | 'chicken'
  | 'fish'
  | 'egg'
  | 'breakfast'
  | 'snack'
  | 'staple';

export type GroceryCategory =
  | 'protein'
  | 'grains'
  | 'pulses'
  | 'dairy'
  | 'vegetables'
  | 'fruits'
  | 'spices';

export interface Nutrition {
  calories: number;
  protein: number; // g
  carbs: number; // g
  fat: number; // g
  fibre: number; // g
}

export interface Ingredient {
  item: string;
  /** Numeric quantity per single serving (same unit as `unit`). 0 = "to taste". */
  perServing: number;
  unit: 'g' | 'ml' | 'tsp' | 'piece' | 'to taste';
  group: GroceryCategory;
}

export interface Recipe {
  id: string;
  name: string;
  category: MealCategory;
  emoji: string;
  /** one-line plate description */
  blurb: string;
  servingSize: string;
  prepMin: number;
  cookMin: number;
  method: string; // the oil-free method in one phrase
  nutrition: Nutrition; // per single serving
  ingredients: Ingredient[];
  steps: string[];
  storage: string;
  reheat: string;
}

const g = (item: string, perServing: number, group: GroceryCategory): Ingredient => ({ item, perServing, unit: 'g', group });
const piece = (item: string, perServing: number, group: GroceryCategory): Ingredient => ({ item, perServing, unit: 'piece', group });
const tsp = (item: string, perServing: number, group: GroceryCategory): Ingredient => ({ item, perServing, unit: 'tsp', group });
const ml = (item: string, perServing: number, group: GroceryCategory): Ingredient => ({ item, perServing, unit: 'ml', group });
const taste = (item: string, group: GroceryCategory): Ingredient => ({ item, perServing: 0, unit: 'to taste', group });

export const RECIPES: Recipe[] = [
  // ---------- DALS ----------
  {
    id: 'tomato-dal',
    name: 'Tomato Dal',
    category: 'dal',
    emoji: '🍲',
    blurb: 'Soft toor dal simmered with tomato and an oil-free water tempering.',
    servingSize: '≈150 g cooked',
    prepMin: 10,
    cookMin: 25,
    method: 'Pressure cook + water tempering (no oil)',
    nutrition: { calories: 160, protein: 9, carbs: 26, fat: 1.5, fibre: 6 },
    ingredients: [
      g('Toor dal (dry)', 40, 'pulses'),
      g('Tomato', 80, 'vegetables'),
      g('Onion', 30, 'vegetables'),
      g('Garlic', 5, 'vegetables'),
      piece('Green chilli', 1, 'vegetables'),
      tsp('Turmeric', 0.25, 'spices'),
      tsp('Cumin seeds', 0.25, 'spices'),
      tsp('Mustard seeds', 0.25, 'spices'),
      taste('Curry leaves', 'vegetables'),
      taste('Coriander', 'vegetables'),
      taste('Tamarind (optional)', 'spices'),
      taste('Salt', 'spices'),
    ],
    steps: [
      'Rinse toor dal well. Pressure cook with turmeric and 2.5× water until very soft (3–4 whistles).',
      'In a non-stick pan, splutter mustard and cumin in 1–2 tbsp water (no oil). Add curry leaves, chopped garlic and green chilli; cook 1 min with a splash of water.',
      'Add onion and tomato; cook down to a soft mash, adding water as needed.',
      'Stir in the cooked dal, salt and tamarind if using. Simmer 5 min to the consistency you like.',
      'Finish with fresh coriander.',
    ],
    storage: 'Fridge 3–4 days in an airtight box. Freeze later-week portions.',
    reheat: 'Reheat on stove or microwave with a splash of water until piping hot throughout.',
  },
  {
    id: 'palak-dal',
    name: 'Palak Dal',
    category: 'dal',
    emoji: '🍲',
    blurb: 'Toor dal with fresh spinach — iron-rich, oil-free.',
    servingSize: '≈150 g cooked',
    prepMin: 10,
    cookMin: 25,
    method: 'Pressure cook + water tempering (no oil)',
    nutrition: { calories: 150, protein: 10, carbs: 23, fat: 1.5, fibre: 6 },
    ingredients: [
      g('Toor dal (dry)', 40, 'pulses'),
      g('Spinach (palak)', 70, 'vegetables'),
      g('Tomato', 50, 'vegetables'),
      g('Onion', 30, 'vegetables'),
      g('Garlic', 5, 'vegetables'),
      piece('Green chilli', 1, 'vegetables'),
      tsp('Turmeric', 0.25, 'spices'),
      tsp('Cumin seeds', 0.25, 'spices'),
      tsp('Mustard seeds', 0.25, 'spices'),
      taste('Curry leaves', 'vegetables'),
      taste('Salt', 'spices'),
    ],
    steps: [
      'Pressure cook rinsed toor dal with turmeric and 2.5× water until soft.',
      'Water-splutter mustard and cumin in a non-stick pan; add garlic, chilli and curry leaves.',
      'Add onion and tomato, cook soft with a little water, then add chopped spinach and wilt 2–3 min.',
      'Add cooked dal and salt; simmer 5 min. Mash lightly for a smooth finish.',
    ],
    storage: 'Fridge 3–4 days. Spinach dals are best eaten within 2 days for colour.',
    reheat: 'Reheat with a splash of water until steaming hot.',
  },
  {
    id: 'lauki-dal',
    name: 'Lauki Dal',
    category: 'dal',
    emoji: '🍲',
    blurb: 'Light bottle-gourd dal, gentle and oil-free.',
    servingSize: '≈150 g cooked',
    prepMin: 10,
    cookMin: 25,
    method: 'Pressure cook + water tempering (no oil)',
    nutrition: { calories: 140, protein: 8, carbs: 22, fat: 1, fibre: 5 },
    ingredients: [
      g('Toor dal (dry)', 40, 'pulses'),
      g('Bottle gourd (lauki)', 90, 'vegetables'),
      g('Tomato', 50, 'vegetables'),
      g('Onion', 30, 'vegetables'),
      g('Garlic', 5, 'vegetables'),
      piece('Green chilli', 1, 'vegetables'),
      tsp('Turmeric', 0.25, 'spices'),
      tsp('Cumin seeds', 0.25, 'spices'),
      taste('Curry leaves', 'vegetables'),
      taste('Salt', 'spices'),
    ],
    steps: [
      'Peel and dice bottle gourd. Pressure cook with toor dal, turmeric and 2.5× water until soft.',
      'Water-temper cumin, garlic, chilli and curry leaves in a non-stick pan.',
      'Add onion and tomato, cook soft, then fold in the cooked dal-and-lauki with salt.',
      'Simmer 5 min and mash lightly.',
    ],
    storage: 'Fridge 3–4 days. Freeze later-week portions.',
    reheat: 'Reheat with a splash of water until piping hot.',
  },

  // ---------- VEGETABLES ----------
  {
    id: 'beans-poriyal',
    name: 'Beans Poriyal',
    category: 'vegetable',
    emoji: '🫛',
    blurb: 'Crunchy stir-steamed beans with mustard and curry leaves — no oil.',
    servingSize: '≈150 g',
    prepMin: 10,
    cookMin: 12,
    method: 'Water-sauté / steam in non-stick pan',
    nutrition: { calories: 70, protein: 3, carbs: 12, fat: 0.5, fibre: 5 },
    ingredients: [
      g('French beans', 150, 'vegetables'),
      tsp('Mustard seeds', 0.25, 'spices'),
      tsp('Cumin seeds', 0.25, 'spices'),
      piece('Green chilli', 1, 'vegetables'),
      tsp('Turmeric', 0.2, 'spices'),
      g('Grated coconut (optional)', 5, 'vegetables'),
      taste('Curry leaves', 'vegetables'),
      taste('Salt', 'spices'),
    ],
    steps: [
      'Finely chop beans. In a non-stick pan, splutter mustard and cumin in 1–2 tbsp water.',
      'Add curry leaves and green chilli, then the beans, turmeric and salt.',
      'Add a few tablespoons of water, cover and steam-cook 8–10 min, stirring, until tender-crisp.',
      'Optional: finish with a little grated coconut.',
    ],
    storage: 'Fridge 3–4 days in an airtight box.',
    reheat: 'Microwave 1–2 min or warm in a pan with a splash of water.',
  },
  {
    id: 'carrot-poriyal',
    name: 'Carrot Poriyal',
    category: 'vegetable',
    emoji: '🥕',
    blurb: 'Sweet grated-carrot poriyal, oil-free.',
    servingSize: '≈150 g',
    prepMin: 10,
    cookMin: 10,
    method: 'Water-sauté / steam in non-stick pan',
    nutrition: { calories: 75, protein: 2, carbs: 15, fat: 0.5, fibre: 4 },
    ingredients: [
      g('Carrot', 150, 'vegetables'),
      tsp('Mustard seeds', 0.25, 'spices'),
      tsp('Cumin seeds', 0.25, 'spices'),
      piece('Green chilli', 1, 'vegetables'),
      tsp('Turmeric', 0.2, 'spices'),
      taste('Curry leaves', 'vegetables'),
      taste('Salt', 'spices'),
    ],
    steps: [
      'Grate or finely chop carrots.',
      'Water-splutter mustard and cumin in a non-stick pan; add curry leaves and chilli.',
      'Add carrot, turmeric, salt and a splash of water; cover and cook 6–8 min until tender.',
    ],
    storage: 'Fridge 3–4 days in an airtight box.',
    reheat: 'Microwave 1–2 min or warm in a pan.',
  },
  {
    id: 'cabbage-poriyal',
    name: 'Cabbage Poriyal',
    category: 'vegetable',
    emoji: '🥬',
    blurb: 'Quick shredded-cabbage poriyal, oil-free.',
    servingSize: '≈150 g',
    prepMin: 8,
    cookMin: 10,
    method: 'Water-sauté / steam in non-stick pan',
    nutrition: { calories: 55, protein: 2.5, carbs: 10, fat: 0.3, fibre: 4 },
    ingredients: [
      g('Cabbage', 150, 'vegetables'),
      tsp('Mustard seeds', 0.25, 'spices'),
      tsp('Cumin seeds', 0.25, 'spices'),
      piece('Green chilli', 1, 'vegetables'),
      tsp('Turmeric', 0.2, 'spices'),
      taste('Curry leaves', 'vegetables'),
      taste('Salt', 'spices'),
    ],
    steps: [
      'Shred cabbage finely.',
      'Water-splutter mustard and cumin; add curry leaves and chilli.',
      'Add cabbage, turmeric and salt; cook uncovered 6–8 min, stirring, until just tender.',
    ],
    storage: 'Fridge 3–4 days in an airtight box.',
    reheat: 'Microwave 1 min or warm in a pan.',
  },
  {
    id: 'bottlegourd-poriyal',
    name: 'Bottle Gourd Poriyal',
    category: 'vegetable',
    emoji: '🥒',
    blurb: 'Soft lauki poriyal, light and oil-free.',
    servingSize: '≈150 g',
    prepMin: 10,
    cookMin: 12,
    method: 'Water-sauté / steam in non-stick pan',
    nutrition: { calories: 45, protein: 1.5, carbs: 9, fat: 0.2, fibre: 3 },
    ingredients: [
      g('Bottle gourd (lauki)', 160, 'vegetables'),
      tsp('Mustard seeds', 0.25, 'spices'),
      tsp('Cumin seeds', 0.25, 'spices'),
      piece('Green chilli', 1, 'vegetables'),
      tsp('Turmeric', 0.2, 'spices'),
      taste('Curry leaves', 'vegetables'),
      taste('Salt', 'spices'),
    ],
    steps: [
      'Peel and finely dice bottle gourd.',
      'Water-splutter mustard and cumin; add curry leaves and chilli.',
      'Add lauki, turmeric, salt and a splash of water; cover and cook 10 min until soft.',
    ],
    storage: 'Fridge 3–4 days in an airtight box.',
    reheat: 'Microwave 1–2 min with a splash of water.',
  },

  // ---------- CHICKEN (dry) ----------
  {
    id: 'chicken-dry-spicy',
    name: 'Dry Spicy Chicken',
    category: 'chicken',
    emoji: '🍗',
    blurb: 'Masala-coated dry chicken, pan-roasted with no oil.',
    servingSize: '150 g raw chicken',
    prepMin: 15,
    cookMin: 20,
    method: 'Non-stick pan, cook in its own moisture (no oil)',
    nutrition: { calories: 200, protein: 31, carbs: 4, fat: 6, fibre: 1 },
    ingredients: [
      g('Chicken (boneless/curry cut)', 150, 'protein'),
      tsp('Ginger-garlic paste', 1, 'vegetables'),
      g('Onion', 30, 'vegetables'),
      tsp('Chilli powder', 0.5, 'spices'),
      tsp('Coriander powder', 0.5, 'spices'),
      tsp('Turmeric', 0.25, 'spices'),
      ml('Lemon juice', 5, 'fruits'),
      taste('Salt', 'spices'),
    ],
    steps: [
      'Marinate chicken 15 min with ginger-garlic paste, turmeric, chilli and coriander powder, salt and lemon.',
      'Heat a non-stick pan, add chicken and a splash of water; cover and cook on medium — the chicken releases its own moisture.',
      'Add sliced onion; keep cooking uncovered, stirring, until the liquid dries and the masala coats the chicken.',
      'Roast 2–3 min more for dry, slightly charred edges. Finish with lemon.',
    ],
    storage: 'Fridge 3–4 days. Freeze if cooking ahead.',
    reheat: 'Reheat in a hot non-stick pan or microwave until steaming (74 °C / piping hot).',
  },
  {
    id: 'chicken-roast',
    name: 'Oil-Free Chicken Roast',
    category: 'chicken',
    emoji: '🍗',
    blurb: 'Peppery dry-roast chicken, air fryer or pan.',
    servingSize: '150 g raw chicken',
    prepMin: 15,
    cookMin: 22,
    method: 'Air fryer or non-stick pan (no oil)',
    nutrition: { calories: 205, protein: 32, carbs: 3, fat: 6, fibre: 0 },
    ingredients: [
      g('Chicken (curry cut)', 150, 'protein'),
      tsp('Ginger-garlic paste', 1, 'vegetables'),
      tsp('Black pepper (coarse)', 0.5, 'spices'),
      tsp('Chilli powder', 0.4, 'spices'),
      tsp('Turmeric', 0.25, 'spices'),
      ml('Lemon juice', 5, 'fruits'),
      taste('Salt', 'spices'),
    ],
    steps: [
      'Marinate chicken 15 min with ginger-garlic paste, pepper, chilli, turmeric, salt and lemon.',
      'Air fryer: 180 °C for ~18–20 min, turning once, until cooked and dry-edged.',
      'Pan: cook covered with a splash of water, then uncover and roast until dry and browned.',
      'Rest 2 min; squeeze over more lemon.',
    ],
    storage: 'Fridge 3–4 days. Freeze if cooking ahead.',
    reheat: 'Air fryer 3–4 min or hot pan until piping hot.',
  },

  // ---------- FISH (dry) ----------
  {
    id: 'bangda-masala',
    name: 'Dry Masala Bangda',
    category: 'fish',
    emoji: '🐟',
    blurb: 'Mackerel coated in dry masala, air-fried — no oil, no gravy.',
    servingSize: '1 medium fish (≈120 g edible)',
    prepMin: 15,
    cookMin: 18,
    method: 'Air fryer or non-stick pan (no oil)',
    nutrition: { calories: 250, protein: 24, carbs: 2, fat: 16, fibre: 0 },
    ingredients: [
      piece('Bangda (mackerel), whole medium', 1, 'protein'),
      tsp('Ginger-garlic paste', 1, 'vegetables'),
      tsp('Chilli powder', 0.6, 'spices'),
      tsp('Turmeric', 0.25, 'spices'),
      tsp('Coriander powder', 0.4, 'spices'),
      ml('Lemon juice', 5, 'fruits'),
      taste('Salt', 'spices'),
    ],
    steps: [
      'Clean and slit the fish. Marinate 15 min with ginger-garlic, chilli, turmeric, coriander powder, salt and lemon.',
      'Air fryer: 180 °C ~12–15 min, turning once. Pan: cook on a hot non-stick pan, turning gently, until flesh flakes.',
      'Cook until the flesh is opaque and flakes easily (safe doneness). Thicker fish needs a few minutes more.',
      'Finish with lemon. Keep it dry — no water added.',
    ],
    storage: 'Best cooked fresh. If needed, fridge 1–2 days only; freeze raw in single portions.',
    reheat: 'Air fryer 3–4 min; avoid microwaving fish if you can (texture).',
  },
  {
    id: 'roopchand-masala',
    name: 'Dry Masala Roopchand',
    category: 'fish',
    emoji: '🐟',
    blurb: 'Pomfret-style dry masala fish, air-fried, no gravy.',
    servingSize: '1 medium steak (≈130 g edible)',
    prepMin: 15,
    cookMin: 18,
    method: 'Air fryer or non-stick pan (no oil)',
    nutrition: { calories: 180, protein: 24, carbs: 2, fat: 8, fibre: 0 },
    ingredients: [
      piece('Roopchand steak/piece, medium', 1, 'protein'),
      tsp('Ginger-garlic paste', 1, 'vegetables'),
      tsp('Black pepper', 0.4, 'spices'),
      tsp('Chilli powder', 0.5, 'spices'),
      tsp('Turmeric', 0.25, 'spices'),
      ml('Lemon juice', 5, 'fruits'),
      taste('Salt', 'spices'),
    ],
    steps: [
      'Clean the steak and slit. Marinate 15 min with ginger-garlic, pepper, chilli, turmeric, salt and lemon.',
      'Air fryer: 180 °C ~14–16 min, turning once. Pan: hot non-stick, turn gently.',
      'Cook until the flesh is opaque and flakes; thicker steaks need longer.',
      'Finish with lemon. Keep dry — no water.',
    ],
    storage: 'Best cooked fresh. Fridge 1–2 days; freeze raw in single portions.',
    reheat: 'Air fryer 3–4 min until hot.',
  },

  // ---------- EGGS (dry) ----------
  {
    id: 'eggs-boiled',
    name: 'Boiled Eggs',
    category: 'egg',
    emoji: '🥚',
    blurb: 'Two simple boiled eggs.',
    servingSize: '2 whole eggs',
    prepMin: 1,
    cookMin: 10,
    method: 'Boil (no oil)',
    nutrition: { calories: 155, protein: 13, carbs: 1, fat: 11, fibre: 0 },
    ingredients: [piece('Eggs', 2, 'protein'), taste('Salt & pepper', 'spices')],
    steps: [
      'Place eggs in water, bring to a boil, then simmer 8–10 min.',
      'Cool in cold water, peel. Season with salt and pepper.',
    ],
    storage: 'Boiled eggs: fridge up to 3–4 days in shell.',
    reheat: 'Eat cold, or warm briefly in hot water.',
  },
  {
    id: 'eggs-masala',
    name: 'Dry Masala Eggs',
    category: 'egg',
    emoji: '🥚',
    blurb: 'Boiled eggs tossed in a dry, oil-free masala.',
    servingSize: '2 whole eggs',
    prepMin: 5,
    cookMin: 12,
    method: 'Non-stick pan, water-cooked masala (no oil)',
    nutrition: { calories: 175, protein: 14, carbs: 4, fat: 11, fibre: 1 },
    ingredients: [
      piece('Eggs', 2, 'protein'),
      g('Onion', 30, 'vegetables'),
      tsp('Chilli powder', 0.4, 'spices'),
      tsp('Turmeric', 0.2, 'spices'),
      taste('Curry leaves', 'vegetables'),
      taste('Salt', 'spices'),
    ],
    steps: [
      'Boil and peel eggs; halve them.',
      'In a non-stick pan, cook onion in a splash of water with chilli, turmeric and salt until soft and dry.',
      'Add the eggs cut-side down, coat with masala and warm 2 min. Keep dry.',
    ],
    storage: 'Best fresh; fridge 1–2 days.',
    reheat: 'Warm briefly in a non-stick pan.',
  },
  {
    id: 'eggs-pepper',
    name: 'Dry Pepper Eggs',
    category: 'egg',
    emoji: '🥚',
    blurb: 'Boiled eggs in a peppery dry toss.',
    servingSize: '2 whole eggs',
    prepMin: 5,
    cookMin: 12,
    method: 'Non-stick pan, water-cooked (no oil)',
    nutrition: { calories: 170, protein: 14, carbs: 3, fat: 11, fibre: 0 },
    ingredients: [
      piece('Eggs', 2, 'protein'),
      tsp('Black pepper (coarse)', 0.5, 'spices'),
      g('Onion', 20, 'vegetables'),
      taste('Curry leaves', 'vegetables'),
      taste('Salt', 'spices'),
    ],
    steps: [
      'Boil, peel and halve the eggs.',
      'Soften a little onion with curry leaves in a splash of water in a non-stick pan.',
      'Add eggs, plenty of coarse pepper and salt; toss to coat and warm through. Keep dry.',
    ],
    storage: 'Best fresh; fridge 1–2 days.',
    reheat: 'Warm briefly in a non-stick pan.',
  },
  {
    id: 'egg-bhurji',
    name: 'Oil-Free Egg Bhurji',
    category: 'egg',
    emoji: '🍳',
    blurb: 'Scrambled dry egg bhurji with onion-tomato, no oil.',
    servingSize: '2 whole eggs',
    prepMin: 5,
    cookMin: 10,
    method: 'Non-stick pan scramble (no oil)',
    nutrition: { calories: 180, protein: 14, carbs: 5, fat: 11, fibre: 1 },
    ingredients: [
      piece('Eggs', 2, 'protein'),
      g('Onion', 30, 'vegetables'),
      g('Tomato', 30, 'vegetables'),
      tsp('Chilli powder', 0.3, 'spices'),
      tsp('Turmeric', 0.2, 'spices'),
      taste('Coriander', 'vegetables'),
      taste('Salt', 'spices'),
    ],
    steps: [
      'In a non-stick pan, cook onion and tomato in a splash of water with turmeric, chilli and salt until soft.',
      'Beat the eggs, pour in and scramble on medium, stirring, until just set and dry.',
      'Finish with coriander.',
    ],
    storage: 'Best fresh; fridge 1 day.',
    reheat: 'Warm gently in a non-stick pan.',
  },
  {
    id: 'egg-omelette',
    name: 'Oil-Free Omelette',
    category: 'egg',
    emoji: '🍳',
    blurb: 'Non-stick omelette made without any oil.',
    servingSize: '2 whole eggs',
    prepMin: 3,
    cookMin: 6,
    method: 'Non-stick pan (no oil)',
    nutrition: { calories: 165, protein: 13, carbs: 2, fat: 11, fibre: 0 },
    ingredients: [
      piece('Eggs', 2, 'protein'),
      g('Onion', 20, 'vegetables'),
      piece('Green chilli', 1, 'vegetables'),
      taste('Coriander', 'vegetables'),
      taste('Salt', 'spices'),
    ],
    steps: [
      'Beat eggs with finely chopped onion, chilli, coriander and salt.',
      'Pour into a hot non-stick pan, swirl, and cook on medium-low; flip once. No oil needed on a good non-stick surface.',
    ],
    storage: 'Eat fresh.',
    reheat: 'Best fresh; warm briefly if needed.',
  },

  // ---------- STAPLES ----------
  {
    id: 'white-rice',
    name: 'White Rice (lunch)',
    category: 'staple',
    emoji: '🍚',
    blurb: '150 g cooked white rice for lunch.',
    servingSize: '150 g cooked (≈50 g raw)',
    prepMin: 2,
    cookMin: 15,
    method: 'Boil / pressure cook',
    nutrition: { calories: 195, protein: 4, carbs: 43, fat: 0.4, fibre: 0.6 },
    ingredients: [g('White rice (raw)', 50, 'grains')],
    steps: ['Rinse rice. Cook with ~2× water until fluffy. 50 g raw ≈ 150 g cooked.'],
    storage: 'Fridge 1 day; rice is best fresh.',
    reheat: 'Microwave with a sprinkle of water, or steam.',
  },
  {
    id: 'wheat-roti',
    name: 'Whole-Wheat Roti (dinner)',
    category: 'staple',
    emoji: '🫓',
    blurb: 'Two small whole-wheat rotis, no oil on the dough or tawa.',
    servingSize: '2 small rotis (≈60 g atta)',
    prepMin: 15,
    cookMin: 10,
    method: 'Dry tawa (no oil/ghee)',
    nutrition: { calories: 200, protein: 7, carbs: 40, fat: 2, fibre: 6 },
    ingredients: [g('Whole-wheat atta', 60, 'grains'), taste('Salt', 'spices')],
    steps: [
      'Knead atta with water into a soft dough; rest 15 min.',
      'Roll into small rotis and cook on a hot dry tawa, puffing on the flame. No oil or ghee.',
    ],
    storage: 'Best fresh; keep wrapped in a cloth for the day.',
    reheat: 'Warm on a dry tawa for a few seconds each side.',
  },
  {
    id: 'curd',
    name: 'Plain Curd',
    category: 'staple',
    emoji: '🥛',
    blurb: 'Plain set curd — dinner side and snack.',
    servingSize: '150 g',
    prepMin: 0,
    cookMin: 0,
    method: 'No cooking',
    nutrition: { calories: 90, protein: 5, carbs: 7, fat: 4.5, fibre: 0 },
    ingredients: [g('Plain curd', 150, 'dairy')],
    steps: ['Serve chilled.'],
    storage: 'Keep refrigerated; use within the pack date.',
    reheat: 'Serve cold.',
  },

  // ---------- BREAKFAST ----------
  {
    id: 'bf-idli-sambar',
    name: 'Idli with Sambar',
    category: 'breakfast',
    emoji: '🍚',
    blurb: 'One steamed idli with a bowl of oil-free sambar.',
    servingSize: '1 idli + sambar',
    prepMin: 5,
    cookMin: 15,
    method: 'Steam (no oil)',
    nutrition: { calories: 140, protein: 5, carbs: 28, fat: 1, fibre: 3 },
    ingredients: [
      piece('Idli', 1, 'grains'),
      g('Sambar (toor dal + veg)', 120, 'pulses'),
    ],
    steps: ['Steam idli. Serve with hot oil-free sambar (dal cooked with vegetables and sambar powder, tempered in water).'],
    storage: 'Batter/sambar fridge 2–3 days.',
    reheat: 'Steam idli; reheat sambar on the stove.',
  },
  {
    id: 'bf-eggs',
    name: 'Two Boiled Eggs',
    category: 'breakfast',
    emoji: '🥚',
    blurb: 'Quick office-friendly breakfast.',
    servingSize: '2 eggs',
    prepMin: 1,
    cookMin: 10,
    method: 'Boil',
    nutrition: { calories: 155, protein: 13, carbs: 1, fat: 11, fibre: 0 },
    ingredients: [piece('Eggs', 2, 'protein'), taste('Salt & pepper', 'spices')],
    steps: ['Boil 8–10 min, peel, season.'],
    storage: 'Fridge up to 3–4 days in shell.',
    reheat: 'Eat cold or warm in hot water.',
  },
  {
    id: 'bf-whey',
    name: 'Whey Protein with Water',
    category: 'breakfast',
    emoji: '🥤',
    blurb: 'One scoop whey (30 g protein) shaken with water — home breakfast / office snack.',
    servingSize: '1 scoop (30 g protein) + water',
    prepMin: 1,
    cookMin: 0,
    method: 'Shake',
    nutrition: { calories: 130, protein: 30, carbs: 3, fat: 1.5, fibre: 0 },
    ingredients: [g('Whey protein', 35, 'dairy'), ml('Water', 250, 'dairy')],
    steps: ['Shake one scoop with water. Fast and portable.'],
    storage: 'Keep powder sealed and dry.',
    reheat: 'Serve cold; drink fresh.',
  },
  {
    id: 'bf-curd-chana',
    name: 'Curd with Roasted Chana',
    category: 'breakfast',
    emoji: '🥣',
    blurb: '150 g plain curd with 25 g roasted chana.',
    servingSize: '150 g curd + 25 g chana',
    prepMin: 2,
    cookMin: 0,
    method: 'No cooking',
    nutrition: { calories: 185, protein: 11, carbs: 20, fat: 6.5, fibre: 5 },
    ingredients: [g('Plain curd', 150, 'dairy'), g('Roasted chana', 25, 'pulses')],
    steps: ['Mix roasted chana into chilled curd. Season lightly if you like.'],
    storage: 'Keep curd refrigerated.',
    reheat: 'Serve cold.',
  },

  // ---------- SNACKS ----------
  {
    id: 'snack-guava',
    name: 'Guava',
    category: 'snack',
    emoji: '🍐',
    blurb: 'One fresh guava.',
    servingSize: '1 medium (≈120 g)',
    prepMin: 1,
    cookMin: 0,
    method: 'Fresh',
    nutrition: { calories: 65, protein: 2, carbs: 14, fat: 0.5, fibre: 5 },
    ingredients: [piece('Guava', 1, 'fruits')],
    steps: ['Wash and eat.'],
    storage: 'Room temp or fridge.',
    reheat: '—',
  },
  {
    id: 'snack-apple',
    name: 'Apple',
    category: 'snack',
    emoji: '🍎',
    blurb: 'One fresh apple.',
    servingSize: '1 medium (≈150 g)',
    prepMin: 1,
    cookMin: 0,
    method: 'Fresh',
    nutrition: { calories: 80, protein: 0.5, carbs: 21, fat: 0.3, fibre: 4 },
    ingredients: [piece('Apple', 1, 'fruits')],
    steps: ['Wash and eat.'],
    storage: 'Fridge.',
    reheat: '—',
  },
  {
    id: 'snack-orange',
    name: 'Orange',
    category: 'snack',
    emoji: '🍊',
    blurb: 'One fresh orange.',
    servingSize: '1 medium (≈130 g)',
    prepMin: 1,
    cookMin: 0,
    method: 'Fresh',
    nutrition: { calories: 62, protein: 1, carbs: 15, fat: 0.2, fibre: 3 },
    ingredients: [piece('Orange', 1, 'fruits')],
    steps: ['Peel and eat.'],
    storage: 'Room temp or fridge.',
    reheat: '—',
  },
  {
    id: 'snack-papaya',
    name: 'Papaya',
    category: 'snack',
    emoji: '🥭',
    blurb: 'A bowl of fresh papaya.',
    servingSize: '≈150 g',
    prepMin: 2,
    cookMin: 0,
    method: 'Fresh',
    nutrition: { calories: 60, protein: 1, carbs: 15, fat: 0.2, fibre: 3 },
    ingredients: [g('Papaya', 150, 'fruits')],
    steps: ['Cube and eat.'],
    storage: 'Fridge, covered.',
    reheat: '—',
  },
  {
    id: 'snack-chana',
    name: 'Roasted Chana',
    category: 'snack',
    emoji: '🫘',
    blurb: 'Optional extra: roasted chana if still hungry.',
    servingSize: '25 g',
    prepMin: 0,
    cookMin: 0,
    method: 'Ready to eat',
    nutrition: { calories: 95, protein: 6, carbs: 13, fat: 2, fibre: 5 },
    ingredients: [g('Roasted chana', 25, 'pulses')],
    steps: ['Eat as a crunchy snack.'],
    storage: 'Airtight jar.',
    reheat: '—',
  },
  {
    id: 'snack-curd',
    name: 'Plain Curd (snack)',
    category: 'snack',
    emoji: '🥛',
    blurb: 'Optional extra: a small bowl of plain curd.',
    servingSize: '100 g',
    prepMin: 0,
    cookMin: 0,
    method: 'No cooking',
    nutrition: { calories: 60, protein: 3.5, carbs: 5, fat: 3, fibre: 0 },
    ingredients: [g('Plain curd', 100, 'dairy')],
    steps: ['Serve chilled.'],
    storage: 'Refrigerate.',
    reheat: '—',
  },
];

export const RECIPE_BY_ID: Record<string, Recipe> = Object.fromEntries(RECIPES.map((r) => [r.id, r]));

export function getRecipe(id: string): Recipe {
  const r = RECIPE_BY_ID[id];
  if (!r) throw new Error(`Unknown recipe: ${id}`);
  return r;
}

export const BREAKFAST_OPTIONS = ['bf-idli-sambar', 'bf-eggs', 'bf-whey', 'bf-curd-chana'];
export const SNACK_FRUIT_OPTIONS = ['snack-guava', 'snack-apple', 'snack-orange', 'snack-papaya'];
