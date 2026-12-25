import {
  DAY_MS,
  latestWeight,
  recentExercise,
  recentSleep,
  recentWeight,
  sumCaloriesToday,
  sumWaterToday,
} from '../db/repositories/health';

/**
 * Deterministic, rule-based assistant that needs NO model and NO network.
 *
 * It answers common health questions directly from the local database, so
 * the assistant is always useful — even on low-end devices that can't run an
 * LLM, or before any model is downloaded. This is the guaranteed-free,
 * guaranteed-available baseline.
 */

export interface FallbackReply {
  text: string;
  /** True when we matched a concrete intent (vs. a generic help reply). */
  matched: boolean;
}

type Handler = (q: string) => Promise<string | null>;

const WATER_RE = /\b(water|hydrat|drink)\b/i;
const CAL_RE = /\b(calorie|kcal|eat|ate|food|intake)\b/i;
const WEIGHT_RE = /\b(weight|weigh|kg|heavier|lighter|lost|gained)\b/i;
const SLEEP_RE = /\b(sleep|slept|rest)\b/i;
const EXERCISE_RE = /\b(exercise|workout|activity|train|run|walk|steps)\b/i;
const GREETING_RE = /\b(hi|hello|hey|yo|good (morning|afternoon|evening))\b/i;

const waterHandler: Handler = async (q) => {
  if (!WATER_RE.test(q)) return null;
  const ml = await sumWaterToday();
  if (ml <= 0) return "You haven't logged any water today yet. Tap + on the dashboard to add some.";
  const litres = (ml / 1000).toFixed(2);
  const goalNote = ml < 2000 ? ` That's below a typical ~2 L goal — consider a few more glasses.` : ' Nice, you\'re well hydrated.';
  return `You've logged ${Math.round(ml)} ml (${litres} L) of water today.${goalNote}`;
};

const calorieHandler: Handler = async (q) => {
  if (!CAL_RE.test(q)) return null;
  const kcal = await sumCaloriesToday();
  if (kcal <= 0) return "No food logged today yet. Add meals from the dashboard and I'll total your calories.";
  return `You've logged about ${Math.round(kcal)} kcal today.`;
};

const weightHandler: Handler = async (q) => {
  if (!WEIGHT_RE.test(q)) return null;
  const latest = await latestWeight();
  if (!latest) return 'No weight entries yet. Log your weight and I can track the trend over time.';
  const history = await recentWeight(60 * DAY_MS, 30);
  let trend = '';
  if (history.length >= 2) {
    const oldest = history[history.length - 1];
    const delta = latest.weight_kg - oldest.weight_kg;
    const dir = delta > 0.1 ? 'up' : delta < -0.1 ? 'down' : 'steady';
    trend =
      dir === 'steady'
        ? ' Your weight has been steady recently.'
        : ` Over your last ${history.length} entries you're ${dir} ${Math.abs(delta).toFixed(1)} kg.`;
  }
  return `Your latest logged weight is ${latest.weight_kg} kg.${trend}`;
};

const sleepHandler: Handler = async (q) => {
  if (!SLEEP_RE.test(q)) return null;
  const sleep = await recentSleep(7 * DAY_MS, 7);
  if (sleep.length === 0) return 'No sleep logged in the last week. Log your sleep and I can show your average.';
  const avg = sleep.reduce((s, r) => s + r.hours, 0) / sleep.length;
  return `Over your last ${sleep.length} nights you've averaged ${avg.toFixed(1)} h of sleep.`;
};

const exerciseHandler: Handler = async (q) => {
  if (!EXERCISE_RE.test(q)) return null;
  const ex = await recentExercise(7 * DAY_MS, 20);
  if (ex.length === 0) return 'No workouts logged in the last week. Log activity and I\'ll summarize it here.';
  const totalMin = ex.reduce((s, r) => s + (r.duration_min ?? 0), 0);
  return `This week you've logged ${ex.length} activit${ex.length === 1 ? 'y' : 'ies'}, about ${Math.round(totalMin)} minutes total.`;
};

const greetingHandler: Handler = async (q) => {
  if (!GREETING_RE.test(q.trim())) return null;
  return "Hi! I'm Vitara, your on-device health companion. Ask me about your water, calories, weight, sleep, or workouts — or download a model in Models for free-form chat.";
};

const HANDLERS: Handler[] = [
  greetingHandler,
  waterHandler,
  calorieHandler,
  weightHandler,
  sleepHandler,
  exerciseHandler,
];

const GENERIC_HELP =
  "I'm running in offline rule-based mode (no AI model loaded), so I can answer questions about your logged data: " +
  'water, calories, weight, sleep, and exercise. For free-form conversation, download a model from the Models tab. ' +
  "I'm not a doctor — please consult a professional for medical concerns.";

export async function fallbackRespond(query: string): Promise<FallbackReply> {
  for (const h of HANDLERS) {
    const r = await h(query);
    if (r) return { text: r, matched: true };
  }
  return { text: GENERIC_HELP, matched: false };
}
