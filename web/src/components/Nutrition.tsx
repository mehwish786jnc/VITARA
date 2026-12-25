import { useMemo } from 'react';
import {
  buildDayPlan,
  dateKey,
  dayNutrition,
  monthAnchor,
  monthDates,
  type Nutrition,
  roundNutrition,
} from '../data/plan';
import { resolveChoices, usePlanner } from '../state/plannerStore';
import { Meter, ProgressRing, Sparkline } from './viz';

const EMPTY: Nutrition = { calories: 0, protein: 0, carbs: 0, fat: 0, fibre: 0 };

export function NutritionScreen() {
  const choicesMap = usePlanner((s) => s.choices);
  const calorieGoal = usePlanner((s) => s.calorieGoal);
  const proteinGoal = usePlanner((s) => s.proteinGoal);
  const setCalorieGoal = usePlanner((s) => s.setCalorieGoal);
  const setProteinGoal = usePlanner((s) => s.setProteinGoal);

  const today = new Date();
  const monthName = today.toLocaleDateString(undefined, { month: 'long' });
  const dates = useMemo(() => monthDates(monthAnchor(today)), [today.getFullYear(), today.getMonth()]);

  const perDay = useMemo(() => {
    return dates.map((date) => {
      const plan = buildDayPlan(date, resolveChoices(choicesMap[dateKey(date)], date));
      return dayNutrition(plan).total;
    });
  }, [dates, choicesMap]);

  const avg = useMemo(() => {
    const n = perDay.length || 1;
    const sum = perDay.reduce<Nutrition>(
      (a, m) => ({
        calories: a.calories + m.calories,
        protein: a.protein + m.protein,
        carbs: a.carbs + m.carbs,
        fat: a.fat + m.fat,
        fibre: a.fibre + m.fibre,
      }),
      { ...EMPTY },
    );
    return roundNutrition({
      calories: sum.calories / n,
      protein: sum.protein / n,
      carbs: sum.carbs / n,
      fat: sum.fat / n,
      fibre: sum.fibre / n,
    });
  }, [perDay]);

  const today0 = roundNutrition(perDay[today.getDate() - 1] ?? EMPTY);
  const calSeries = perDay.map((n) => n.calories);

  return (
    <main className="screen" id="main">
      <header>
        <h1 className="brand">Nutrition</h1>
        <p className="tagline">Calorie &amp; macro estimates from your actual plan</p>
      </header>

      <section className="card" aria-labelledby="goals-h">
        <h2 id="goals-h" className="card-title">Your goals</h2>
        <div className="grid-2">
          <label className="field">
            <span className="field-label">Daily calories (kcal)</span>
            <input
              className="input"
              type="number"
              min={0}
              value={calorieGoal}
              onChange={(e) => setCalorieGoal(Number(e.target.value) || 0)}
            />
          </label>
          <label className="field">
            <span className="field-label">Daily protein (g)</span>
            <input
              className="input"
              type="number"
              min={0}
              value={proteinGoal}
              onChange={(e) => setProteinGoal(Number(e.target.value) || 0)}
            />
          </label>
        </div>
      </section>

      <section className="card" aria-labelledby="today-h">
        <h2 id="today-h" className="card-title">Today · {today.toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}</h2>
        <div className="nutri-row">
          <ProgressRing
            value={today0.calories}
            max={calorieGoal}
            unit=" kcal"
            label="Calories today"
            centerText={`${today0.calories}`}
            subText={`/ ${calorieGoal}`}
            tone={today0.calories > calorieGoal ? 'warn' : 'accent'}
          />
          <div className="meters">
            <Meter label="Protein" value={today0.protein} max={proteinGoal} valueText={`${today0.protein} / ${proteinGoal} g`} />
            <Meter label="Carbs" value={today0.carbs} max={300} valueText={`${today0.carbs} g`} />
            <Meter label="Fat" value={today0.fat} max={70} valueText={`${today0.fat} g`} />
            <Meter label="Fibre" value={today0.fibre} max={38} valueText={`${today0.fibre} g`} />
          </div>
        </div>
      </section>

      <section className="card" aria-labelledby="avg-h">
        <h2 id="avg-h" className="card-title">{monthName} daily average</h2>
        <div className="avg-row">
          <div className="avg-stat"><span className="avg-v">{avg.calories}</span><span className="avg-l">kcal</span></div>
          <div className="avg-stat"><span className="avg-v">{avg.protein}</span><span className="avg-l">protein g</span></div>
          <div className="avg-stat"><span className="avg-v">{avg.carbs}</span><span className="avg-l">carbs g</span></div>
          <div className="avg-stat"><span className="avg-v">{avg.fat}</span><span className="avg-l">fat g</span></div>
          <div className="avg-stat"><span className="avg-v">{avg.fibre}</span><span className="avg-l">fibre g</span></div>
        </div>
        <div className="spark-wrap">
          <Sparkline values={calSeries} ariaLabel={`Daily calories across ${monthName}, averaging ${avg.calories} kcal`} width={320} height={56} />
          <p className="sub">Daily calories across {monthName}</p>
        </div>
      </section>

      <p className="footnote">
        Estimates are based on the recipe serving sizes in this app — not medical advice and not a substitute for a dietitian.
        Change a day’s breakfast or snack and these numbers update.
      </p>
    </main>
  );
}
