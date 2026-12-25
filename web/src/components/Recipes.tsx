import { useMemo, useState } from 'react';
import { type MealCategory, RECIPES, type Recipe } from '../data/recipes';

const FILTERS: { key: MealCategory | 'all'; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'dal', label: 'Dal' },
  { key: 'vegetable', label: 'Vegetables' },
  { key: 'chicken', label: 'Chicken' },
  { key: 'fish', label: 'Fish' },
  { key: 'egg', label: 'Eggs' },
  { key: 'breakfast', label: 'Breakfast' },
  { key: 'snack', label: 'Snacks' },
  { key: 'staple', label: 'Staples' },
];

function RecipeDetail({ recipe, onBack }: { recipe: Recipe; onBack: () => void }) {
  const n = recipe.nutrition;
  return (
    <main className="screen" id="main">
      <button className="btn btn-ghost back" onClick={onBack}>← All recipes</button>
      <div className="recipe-hero">
        <span className={`clay-orb orb-hero orb-${recipe.category}`} aria-hidden="true">{recipe.emoji}</span>
        <h1 className="brand">{recipe.name}</h1>
        <p className="tagline">{recipe.blurb}</p>
      </div>

      <div className="meta-grid">
        <div className="meta-box"><span className="meta-v">{recipe.servingSize}</span><span className="meta-l">Serving</span></div>
        <div className="meta-box"><span className="meta-v">{recipe.prepMin}m</span><span className="meta-l">Prep</span></div>
        <div className="meta-box"><span className="meta-v">{recipe.cookMin}m</span><span className="meta-l">Cook</span></div>
      </div>

      <div className="oilfree-tag">🚫🛢️ Oil-free · {recipe.method}</div>

      <section className="card" aria-labelledby="nutri-h">
        <h2 id="nutri-h" className="card-title">Nutrition (per serving, estimated)</h2>
        <div className="nutri-chips">
          <span className="nchip"><strong>{n.calories}</strong> kcal</span>
          <span className="nchip"><strong>{n.protein} g</strong> protein</span>
          <span className="nchip"><strong>{n.carbs} g</strong> carbs</span>
          <span className="nchip"><strong>{n.fat} g</strong> fat</span>
          <span className="nchip"><strong>{n.fibre} g</strong> fibre</span>
        </div>
      </section>

      <section className="card" aria-labelledby="ing-h">
        <h2 id="ing-h" className="card-title">Ingredients</h2>
        <table className="ing-table">
          <thead>
            <tr><th>Ingredient</th><th>1 serving</th><th>7-day batch</th></tr>
          </thead>
          <tbody>
            {recipe.ingredients.map((ing) => {
              const one = ing.unit === 'to taste' ? 'to taste' : `${+ing.perServing.toFixed(2)} ${ing.unit}`;
              const seven = ing.unit === 'to taste' ? 'to taste' : `${+(ing.perServing * 7).toFixed(1)} ${ing.unit}`;
              return (
                <tr key={ing.item}>
                  <td>{ing.item}</td>
                  <td>{one}</td>
                  <td>{seven}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <p className="sub">7-day batch = this dish once a day for 7 days. Dals &amp; vegetables are eaten at both lunch and dinner, so cook a double batch.</p>
      </section>

      <section className="card" aria-labelledby="method-h">
        <h2 id="method-h" className="card-title">Method</h2>
        <ol className="steps">
          {recipe.steps.map((s, i) => <li key={i}>{s}</li>)}
        </ol>
      </section>

      <section className="card" aria-labelledby="store-h">
        <h2 id="store-h" className="card-title">Storage &amp; reheating</h2>
        <p><strong>Store:</strong> {recipe.storage}</p>
        <p><strong>Reheat:</strong> {recipe.reheat}</p>
      </section>
    </main>
  );
}

export function Recipes() {
  const [filter, setFilter] = useState<MealCategory | 'all'>('all');
  const [query, setQuery] = useState('');
  const [openId, setOpenId] = useState<string | null>(null);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    return RECIPES.filter((r) => {
      if (filter !== 'all' && r.category !== filter) return false;
      if (q && !(`${r.name} ${r.blurb}`.toLowerCase().includes(q))) return false;
      return true;
    });
  }, [filter, query]);

  const open = openId ? RECIPES.find((r) => r.id === openId) : null;
  if (open) return <RecipeDetail recipe={open} onBack={() => setOpenId(null)} />;

  return (
    <main className="screen" id="main">
      <header>
        <h1 className="brand">Recipe Book</h1>
        <p className="tagline">Every recipe is oil-free · protein dishes are dry, never curry</p>
      </header>

      <label className="field">
        <span className="sr-only">Search recipes</span>
        <input
          className="input"
          type="search"
          placeholder="Search recipes…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </label>

      <fieldset className="filter-row" aria-label="Filter by category">
        {FILTERS.map((f) => (
          <button
            key={f.key}
            className={`chip sm${filter === f.key ? ' on' : ''}`}
            aria-pressed={filter === f.key}
            onClick={() => setFilter(f.key)}
          >
            {f.label}
          </button>
        ))}
      </fieldset>

      <p className="sub count">{results.length} recipe{results.length === 1 ? '' : 's'}</p>

      <div className="recipe-grid">
        {results.map((r) => (
          <button key={r.id} className="recipe-card" onClick={() => setOpenId(r.id)}>
            <span className={`clay-orb orb-lg orb-${r.category}`} aria-hidden="true">{r.emoji}</span>
            <span className="recipe-name">{r.name}</span>
            <span className="recipe-kcal">{r.nutrition.calories} kcal · {r.nutrition.protein} g protein</span>
            <span className="recipe-blurb">{r.blurb}</span>
          </button>
        ))}
      </div>
    </main>
  );
}
