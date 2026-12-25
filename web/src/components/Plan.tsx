import { useState } from 'react';
import {
  buildDayPlan,
  dateForDay,
  dateInputToISO,
  dayNutrition,
  PLAN_DAYS,
  PROTEIN_BY_WEEKDAY,
  roundNutrition,
  toDateInputValue,
  WEEK_MENUS,
  WEEKDAY_NAMES,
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

function DayDetail({ dayIndex }: { dayIndex: number }) {
  const startISO = usePlanner((s) => s.startISO);
  const choicesMap = usePlanner((s) => s.choices);
  const done = usePlanner((s) => s.done);
  const setLocation = usePlanner((s) => s.setLocation);
  const setFruit = usePlanner((s) => s.setFruit);
  const toggleDone = usePlanner((s) => s.toggleDone);

  const choices = resolveChoices(choicesMap[dayIndex], dayIndex, startISO);
  const plan = buildDayPlan(dayIndex, startISO, choices);
  const nut = roundNutrition(dayNutrition(plan).total);
  const mealsBySlot: Record<MealSlot, typeof plan.lunch> = {
    breakfast: [plan.breakfast],
    lunch: plan.lunch,
    snack: plan.snack,
    dinner: plan.dinner,
  };

  return (
    <section className="card day-detail" aria-label={`Day ${dayIndex + 1} detail`}>
      <div className="day-detail-head">
        <h3 className="card-title">
          Day {dayIndex + 1} · {plan.date.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'short' })}
        </h3>
        <span className="pill">{nut.calories} kcal · {nut.protein} g protein</span>
      </div>

      <LocationToggle location={choices.location} onChange={(l) => setLocation(dayIndex, l)} />
      {choices.location === 'home' && (
        <label className="field" style={{ marginTop: 10 }}>
          <span className="field-label">Evening fruit</span>
          <select className="input" value={choices.fruitId} onChange={(e) => setFruit(dayIndex, e.target.value)}>
            {SNACK_FRUIT_OPTIONS.map((id) => <option key={id} value={id}>{getRecipe(id).name}</option>)}
          </select>
        </label>
      )}

      {SLOTS.map(({ slot, title }) => {
        const isDone = done[`${dayIndex}:${slot}`] ?? false;
        return (
          <div key={slot} className={`slot${isDone ? ' slot-done' : ''}`}>
            <div className="slot-head">
              <h4 className="slot-title">{title}</h4>
              <button className={`done-btn sm${isDone ? ' on' : ''}`} aria-pressed={isDone} onClick={() => toggleDone(dayIndex, slot)}>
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
  const startISO = usePlanner((s) => s.startISO);
  const setStartDate = usePlanner((s) => s.setStartDate);
  const done = usePlanner((s) => s.done);
  const [selected, setSelected] = useState(0);

  const startValue = toDateInputValue(startISO);

  return (
    <main className="screen" id="main">
      <header>
        <h1 className="brand">30-Day Plan</h1>
        <p className="tagline">Oil-free · one dal &amp; one vegetable per week · fixed protein schedule</p>
      </header>

      <section className="card" aria-labelledby="startlbl">
        <h2 id="startlbl" className="card-title">Plan start date</h2>
        <label className="field">
          <span className="field-label">Day 1 of the plan</span>
          <input
            className="input"
            type="date"
            value={startValue}
            onChange={(e) => {
              if (e.target.value) setStartDate(dateInputToISO(e.target.value));
            }}
          />
        </label>
        <p className="sub">Weekdays default to office breakfasts, weekends to home — change any day below.</p>
      </section>

      <h2 className="section-h">Weekly menu</h2>
      <div className="week-grid">
        {WEEK_MENUS.map((w) => (
          <div key={w.index} className="card week-card">
            <div className="week-label">{w.label}</div>
            <div className="week-line"><span aria-hidden="true">{getRecipe(w.dal).emoji}</span> {getRecipe(w.dal).name}</div>
            <div className="week-line"><span aria-hidden="true">{getRecipe(w.vegetable).emoji}</span> {getRecipe(w.vegetable).name}</div>
          </div>
        ))}
      </div>

      <h2 className="section-h">Calendar</h2>
      <fieldset className="cal-grid" aria-label="30-day calendar">
        {Array.from({ length: PLAN_DAYS }, (_, d) => {
          const date = dateForDay(startISO, d);
          const wd = date.getDay();
          const protein = getRecipe(PROTEIN_BY_WEEKDAY[wd].recipe);
          const slotsDone = SLOTS.filter((s) => done[`${d}:${s.slot}`]).length;
          const allDone = slotsDone === SLOTS.length;
          return (
            <button
              key={d}
              className={`cal-cell${selected === d ? ' sel' : ''}${allDone ? ' complete' : ''}`}
              onClick={() => setSelected(d)}
              aria-pressed={selected === d}
              aria-label={`${WEEKDAY_NAMES[wd]} ${date.getDate()} ${date.toLocaleDateString(undefined, { month: 'short' })} (day ${d + 1}), protein ${protein.name}, ${slotsDone} of ${SLOTS.length} meals done`}
            >
              <span className="cal-dow">{WEEKDAY_NAMES[wd]}</span>
              <span className="cal-num">{date.getDate()}</span>
              <span className="cal-emoji" aria-hidden="true">{protein.emoji}</span>
              {slotsDone > 0 && <span className="cal-dot" aria-hidden="true">{allDone ? '✓' : slotsDone}</span>}
            </button>
          );
        })}
      </fieldset>

      <DayDetail dayIndex={selected} />
    </main>
  );
}
