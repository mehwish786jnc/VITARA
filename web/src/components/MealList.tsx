import { getRecipe } from '../data/recipes';
import type { MealItem } from '../data/plan';

export function mealKcal(items: MealItem[]): number {
  return Math.round(items.reduce((s, it) => s + getRecipe(it.recipeId).nutrition.calories * it.servings, 0));
}

export function mealProtein(items: MealItem[]): number {
  return Math.round(items.reduce((s, it) => s + getRecipe(it.recipeId).nutrition.protein * it.servings, 0));
}

/** A food row: name + exact portion (grams/pieces) + calories & protein. */
export function MealList({ items }: { readonly items: MealItem[] }) {
  return (
    <ul className="meal-list">
      {items.map((it, i) => {
        const r = getRecipe(it.recipeId);
        const kcal = Math.round(r.nutrition.calories * it.servings);
        const protein = Math.round(r.nutrition.protein * it.servings);
        return (
          <li key={`${it.recipeId}-${i}`} className="meal-line">
            <span className={`clay-orb orb-${r.category}`} aria-hidden="true">{r.emoji}</span>
            <div className="ml-main">
              <span className="ml-name">{r.name}</span>
              {it.note && <span className="ml-note">{it.note}</span>}
            </div>
            <div className="ml-facts">
              <span className="ml-portion">{r.servingSize}</span>
              <span className="ml-kcal">{kcal} kcal</span>
              <span className="ml-protein">{protein} g protein</span>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
