import { buildDayPlan, dayNutrition, type MealItem, type MealLocation, PLAN_DAYS, roundNutrition } from '../data/plan';
import { getRecipe, SNACK_FRUIT_OPTIONS } from '../data/recipes';
import { type MealSlot, resolveChoices, usePlanner } from '../state/plannerStore';
import { MealList, mealKcal, mealProtein } from './MealList';
import { Meter, ProgressRing } from './viz';

function fmtDate(d: Date): string {
  return d.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' });
}

function greeting(): string {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

/** How far today is into the plan; clamped to the 30-day window. */
export function todayIndex(startISO: string): { index: number; inWindow: boolean } {
  const start = new Date(startISO);
  start.setHours(0, 0, 0, 0);
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  const raw = Math.floor((now.getTime() - start.getTime()) / 86_400_000);
  return { index: Math.max(0, Math.min(PLAN_DAYS - 1, raw)), inWindow: raw >= 0 && raw < PLAN_DAYS };
}

export function LocationToggle({
  location,
  onChange,
}: {
  readonly location: MealLocation;
  readonly onChange: (l: MealLocation) => void;
}) {
  return (
    <fieldset className="loc-toggle" aria-label="Where are you eating today">
      <button className={location === 'home' ? 'on' : ''} aria-pressed={location === 'home'} onClick={() => onChange('home')}>
        🏠 Home
      </button>
      <button className={location === 'office' ? 'on' : ''} aria-pressed={location === 'office'} onClick={() => onChange('office')}>
        🏢 Office
      </button>
    </fieldset>
  );
}

function MealCard({
  slot,
  title,
  items,
  dayIndex,
}: {
  readonly slot: MealSlot;
  readonly title: string;
  readonly items: MealItem[];
  readonly dayIndex: number;
}) {
  const done = usePlanner((s) => s.done[`${dayIndex}:${slot}`] ?? false);
  const toggleDone = usePlanner((s) => s.toggleDone);

  return (
    <div className={`meal-card${done ? ' meal-done' : ''}`}>
      <div className="meal-head">
        <h3 className="meal-title">{title}</h3>
        <span className="meal-sum">{mealKcal(items)} kcal · {mealProtein(items)} g protein</span>
      </div>
      <MealList items={items} />
      <button className={`done-btn${done ? ' on' : ''}`} onClick={() => toggleDone(dayIndex, slot)} aria-pressed={done}>
        {done ? '✓ Completed' : 'Mark complete'}
      </button>
    </div>
  );
}

const SLOTS: MealSlot[] = ['breakfast', 'lunch', 'snack', 'dinner'];

export function Today() {
  const startISO = usePlanner((s) => s.startISO);
  const choicesMap = usePlanner((s) => s.choices);
  const done = usePlanner((s) => s.done);
  const calorieGoal = usePlanner((s) => s.calorieGoal);
  const proteinGoal = usePlanner((s) => s.proteinGoal);
  const setLocation = usePlanner((s) => s.setLocation);
  const setFruit = usePlanner((s) => s.setFruit);

  const { index, inWindow } = todayIndex(startISO);
  const choices = resolveChoices(choicesMap[index], index, startISO);
  const plan = buildDayPlan(index, startISO, choices);
  const nut = roundNutrition(dayNutrition(plan).total);

  const completedCount = SLOTS.filter((s) => done[`${index}:${s}`]).length;

  return (
    <main className="screen" id="main">
      <a href="#meals" className="skip-link">Skip to meals</a>
      <header className="page-head">
        <div>
          <p className="greeting">{greeting()}</p>
          <h1 className="brand">Today</h1>
          <p className="tagline">
            {fmtDate(plan.date)} · Day {index + 1} of {PLAN_DAYS} · {plan.week.label}
          </p>
        </div>
      </header>
      {!inWindow && (
        <p className="notice">Today is outside your 30-day plan window — showing the nearest plan day. Set a new start date in Plan.</p>
      )}

      <div className="dash-grid">
        {/* Left: the day's meals */}
        <div className="dash-main">
          <output className="progress-line">
            <strong>{completedCount}/4</strong> meals completed · <strong>{nut.calories}</strong> kcal planned today
          </output>
          <h2 className="section-h" id="meals">Today’s meals</h2>
          <MealCard slot="breakfast" title="Breakfast" items={[plan.breakfast]} dayIndex={index} />
          <MealCard slot="lunch" title="Lunch" items={plan.lunch} dayIndex={index} />
          <MealCard slot="snack" title="Evening snack" items={plan.snack} dayIndex={index} />
          <MealCard slot="dinner" title="Dinner" items={plan.dinner} dayIndex={index} />
          <p className="footnote">
            Portions and calories are home-cook estimates, not medical advice. Everything is oil-free; protein dishes are dry.
            Your plan and tracking stay on this device.
          </p>
        </div>

        {/* Right: controls + nutrition summary */}
        <aside className="dash-side">
          <section className="card" aria-labelledby="loc-h">
            <h2 id="loc-h" className="card-title">Home or office today?</h2>
            <LocationToggle location={choices.location} onChange={(l) => setLocation(index, l)} />
            <p className="sub">
              {choices.location === 'home'
                ? 'Home: whey shake (30 g protein) at breakfast; fresh fruit as your evening snack.'
                : 'Office: idli + sambar at breakfast; whey shake (30 g protein) as your evening snack.'}
            </p>
            {choices.location === 'home' && (
              <label className="field" style={{ marginTop: 10 }}>
                <span className="field-label">Evening fruit</span>
                <select className="input" value={choices.fruitId} onChange={(e) => setFruit(index, e.target.value)}>
                  {SNACK_FRUIT_OPTIONS.map((id) => <option key={id} value={id}>{getRecipe(id).name}</option>)}
                </select>
              </label>
            )}
          </section>

          <section className="card" aria-labelledby="nutri">
            <h2 id="nutri" className="card-title">Today’s nutrition</h2>
            <div className="ring-wrap">
              <ProgressRing
                value={nut.calories}
                max={calorieGoal}
                unit=" kcal"
                label="Calories"
                centerText={`${nut.calories}`}
                subText={`/ ${calorieGoal} kcal`}
                tone={nut.calories > calorieGoal ? 'warn' : 'accent'}
              />
            </div>
            <div className="meters">
              <Meter label="Protein" value={nut.protein} max={proteinGoal} valueText={`${nut.protein} / ${proteinGoal} g`} />
              <Meter label="Carbs" value={nut.carbs} max={300} valueText={`${nut.carbs} g`} />
              <Meter label="Fat" value={nut.fat} max={70} valueText={`${nut.fat} g`} />
              <Meter label="Fibre" value={nut.fibre} max={38} valueText={`${nut.fibre} g`} />
            </div>
          </section>

          <section className="card hero-card" aria-labelledby="todayfocus">
            <h2 id="todayfocus" className="card-title">This week’s kitchen</h2>
            <div className="focus-item">
              <span className="clay-orb orb-dal" aria-hidden="true">{getRecipe(plan.week.dal).emoji}</span>
              <div>
                <div className="focus-label">Weekly dal</div>
                <div className="focus-name">{getRecipe(plan.week.dal).name}</div>
              </div>
            </div>
            <div className="focus-item">
              <span className="clay-orb orb-vegetable" aria-hidden="true">{getRecipe(plan.week.vegetable).emoji}</span>
              <div>
                <div className="focus-label">Weekly vegetable</div>
                <div className="focus-name">{getRecipe(plan.week.vegetable).name}</div>
              </div>
            </div>
          </section>
        </aside>
      </div>
    </main>
  );
}
