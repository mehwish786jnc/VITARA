import { useState } from 'react';
import {
  addMonths,
  buildDayPlan,
  dateKey,
  dayNutrition,
  isSameDay,
  monthAnchor,
  monthDates,
  PROTEIN_BY_WEEKDAY,
  roundNutrition,
  WEEK_MENUS,
} from '../data/plan';
import { getRecipe, SNACK_FRUIT_OPTIONS } from '../data/recipes';
import { type MealSlot, resolveChoices, usePlanner } from '../state/plannerStore';
import { LocationToggle } from './Today';
import { MealList } from './MealList';

const SLOTS: { slot: MealSlot; title: string }[] = [
  { slot: 'breakfast', title: 'Breakfast' },
  { slot: 'lunch', title: 'Lunch' },
  { slot: 'snack', title: 'Evening snack' },
  { slot: 'dinner', title: 'Dinner' },
];

// Monday-first weekday header for the calendar grid.
const HEAD = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

function DayDetail({ date }: { readonly date: Date }) {
  const choicesMap = usePlanner((s) => s.choices);
  const done = usePlanner((s) => s.done);
  const setLocation = usePlanner((s) => s.setLocation);
  const setFruit = usePlanner((s) => s.setFruit);
  const toggleDone = usePlanner((s) => s.toggleDone);

  const key = dateKey(date);
  const choices = resolveChoices(choicesMap[key], date);
  const plan = buildDayPlan(date, choices);
  const nut = roundNutrition(dayNutrition(plan).total);
  const mealsBySlot: Record<MealSlot, typeof plan.lunch> = {
    breakfast: [plan.breakfast],
    lunch: plan.lunch,
    snack: plan.snack,
    dinner: plan.dinner,
  };

  return (
    <section className="card day-detail" aria-label={`${plan.date.toDateString()} detail`}>
      <div className="day-detail-head">
        <h3 className="card-title">
          {plan.date.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}
        </h3>
        <span className="pill">{nut.calories} kcal · {nut.protein} g protein</span>
      </div>

      <LocationToggle location={choices.location} onChange={(l) => setLocation(key, l)} />
      {choices.location === 'home' && (
        <label className="field" style={{ marginTop: 10 }}>
          <span className="field-label">Evening fruit</span>
          <select className="input" value={choices.fruitId} onChange={(e) => setFruit(key, e.target.value)}>
            {SNACK_FRUIT_OPTIONS.map((id) => <option key={id} value={id}>{getRecipe(id).name}</option>)}
          </select>
        </label>
      )}

      {SLOTS.map(({ slot, title }) => {
        const isDone = done[`${key}:${slot}`] ?? false;
        return (
          <div key={slot} className={`slot${isDone ? ' slot-done' : ''}`}>
            <div className="slot-head">
              <h4 className="slot-title">{title}</h4>
              <button className={`done-btn sm${isDone ? ' on' : ''}`} aria-pressed={isDone} onClick={() => toggleDone(key, slot)}>
                {isDone ? '✓' : 'Done'}
              </button>
            </div>
            <MealList items={mealsBySlot[slot]} />
          </div>
        );
      })}
    </section>
  );
}

export function Plan() {
  const done = usePlanner((s) => s.done);
  const today = new Date();
  const [anchor, setAnchor] = useState(() => monthAnchor());
  const [selected, setSelected] = useState<Date>(() => new Date());

  const dates = monthDates(anchor);
  const monthLabel = anchor.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
  // Leading blank cells so day 1 sits under its real weekday (Monday-first grid).
  const leadBlanks = (anchor.getDay() + 6) % 7;

  const goMonth = (delta: number) => {
    const next = addMonths(anchor, delta);
    setAnchor(next);
    const isCurrent = next.getFullYear() === today.getFullYear() && next.getMonth() === today.getMonth();
    setSelected(isCurrent ? new Date() : new Date(next.getFullYear(), next.getMonth(), 1));
  };

  return (
    <main className="screen" id="main">
      <header>
        <h1 className="brand">Meal Plan</h1>
        <p className="tagline">Oil-free · one dal &amp; one vegetable per week · fixed protein by weekday</p>
      </header>

      <div className="cal-nav">
        <button className="cal-nav-btn" onClick={() => goMonth(-1)} aria-label="Previous month">‹</button>
        <h2 className="cal-month">{monthLabel}</h2>
        <button className="cal-nav-btn" onClick={() => goMonth(1)} aria-label="Next month">›</button>
      </div>

      <fieldset className="cal-grid" aria-label={`${monthLabel} calendar`}>
        {HEAD.map((h) => <span key={h} className="cal-head" aria-hidden="true">{h}</span>)}
        {Array.from({ length: leadBlanks }, (_, i) => <span key={`b${i}`} className="cal-blank" aria-hidden="true" />)}
        {dates.map((date) => {
          const protein = getRecipe(PROTEIN_BY_WEEKDAY[date.getDay()].recipe);
          const key = dateKey(date);
          const slotsDone = SLOTS.filter((s) => done[`${key}:${s.slot}`]).length;
          const allDone = slotsDone === SLOTS.length;
          const sel = isSameDay(date, selected);
          const isToday = isSameDay(date, today);
          return (
            <button
              key={key}
              className={`cal-cell${sel ? ' sel' : ''}${allDone ? ' complete' : ''}${isToday ? ' today' : ''}`}
              onClick={() => setSelected(date)}
              aria-pressed={sel}
              aria-label={`${date.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}, protein ${protein.name}, ${slotsDone} of ${SLOTS.length} meals done`}
            >
              <span className="cal-num">{date.getDate()}</span>
              <span className="cal-emoji" aria-hidden="true">{protein.emoji}</span>
              {slotsDone > 0 && <span className="cal-dot" aria-hidden="true">{allDone ? '✓' : slotsDone}</span>}
            </button>
          );
        })}
      </fieldset>

      <DayDetail date={selected} />

      <h2 className="section-h">Weekly menu (by week of month)</h2>
      <div className="week-grid">
        {WEEK_MENUS.map((w) => (
          <div key={w.index} className="card week-card">
            <div className="week-label">{w.label}</div>
            <div className="week-line"><span aria-hidden="true">{getRecipe(w.dal).emoji}</span> {getRecipe(w.dal).name}</div>
            <div className="week-line"><span aria-hidden="true">{getRecipe(w.vegetable).emoji}</span> {getRecipe(w.vegetable).name}</div>
          </div>
        ))}
      </div>
    </main>
  );
}
