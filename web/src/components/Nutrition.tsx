import { useMemo } from 'react';
import {
  buildDayPlan,
  dayNutrition,
  type Nutrition,
  PLAN_DAYS,
  roundNutrition,
} from '../data/plan';
import { resolveChoices, usePlanner } from '../state/plannerStore';
import { Meter, ProgressRing, Sparkline } from './viz';
import { todayIndex } from './Today';

const EMPTY: Nutrition = { calories: 0, protein: 0, carbs: 0, fat: 0, fibre: 0 };

export function NutritionScreen() {
  const startISO = usePlanner((s) => s.startISO);
  const choicesMap = usePlanner((s) => s.choices);
  const calorieGoal = usePlanner((s) => s.calorieGoal);
  const proteinGoal = usePlanner((s) => s.proteinGoal);
  const setCalorieGoal = usePlanner((s) => s.setCalorieGoal);
  const setProteinGoal = usePlanner((s) => s.setProteinGoal);

  const { index } = todayIndex(startISO);

  const perDay = useMemo(() => {
    return Array.from({ length: PLAN_DAYS }, (_, d) => {
      const plan = buildDayPlan(d, startISO, resolveChoices(choicesMap[d], d, startISO));
      return dayNutrition(plan).total;
    });
  }, [startISO, choicesMap]);

  const avg = useMemo(() => {
    const sum = perDay.reduce<Nutrition>(
      (a, n) => ({
        calories: a.calories + n.calories,
        protein: a.protein + n.protein,
        carbs: a.carbs + n.carbs,
        fat: a.fat + n.fat,
        fibre: a.fibre + n.fibre,
      }),
      { ...EMPTY },
    );
    return roundNutrition({
      calories: sum.calories / PLAN_DAYS,
      protein: sum.protein / PLAN_DAYS,
      carbs: sum.carbs / PLAN_DAYS,
      fat: sum.fat / PLAN_DAYS,
      fibre: sum.fibre / PLAN_DAYS,
    });
  }, [perDay]);

  const today = roundNutrition(perDay[index] ?? EMPTY);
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
        <h2 id="today-h" className="card-title">Today (Day {index + 1})</h2>
        <div className="nutri-row">
          <ProgressRing
            value={today.calories}
            max={calorieGoal}
            unit=" kcal"
            label="Calories today"
            centerText={`${today.calories}`}
            subText={`/ ${calorieGoal}`}
            tone={today.calories > calorieGoal ? 'warn' : 'accent'}
          />
          <div className="meters">
            <Meter label="Protein" value={today.protein} max={proteinGoal} valueText={`${today.protein} / ${proteinGoal} g`} />
            <Meter label="Carbs" value={today.carbs} max={300} valueText={`${today.carbs} g`} />
            <Meter label="Fat" value={today.fat} max={70} valueText={`${today.fat} g`} />
            <Meter label="Fibre" value={today.fibre} max={38} valueText={`${today.fibre} g`} />
          </div>
        </div>
      </section>

      <section className="card" aria-labelledby="avg-h">
        <h2 id="avg-h" className="card-title">30-day daily average</h2>
        <div className="avg-row">
          <div className="avg-stat"><span className="avg-v">{avg.calories}</span><span className="avg-l">kcal</span></div>
          <div className="avg-stat"><span className="avg-v">{avg.protein}</span><span className="avg-l">protein g</span></div>
          <div className="avg-stat"><span className="avg-v">{avg.carbs}</span><span className="avg-l">carbs g</span></div>
          <div className="avg-stat"><span className="avg-v">{avg.fat}</span><span className="avg-l">fat g</span></div>
          <div className="avg-stat"><span className="avg-v">{avg.fibre}</span><span className="avg-l">fibre g</span></div>
        </div>
        <div className="spark-wrap">
          <Sparkline values={calSeries} ariaLabel={`Daily calories across 30 days, averaging ${avg.calories} kcal`} width={320} height={56} />
          <p className="sub">Daily calories across the 30-day plan</p>
        </div>
      </section>

      <p className="footnote">
        Estimates are based on the recipe serving sizes in this app — not medical advice and not a substitute for a dietitian.
        Change a day’s breakfast or snack and these numbers update.
      </p>
    </main>
  );
}
