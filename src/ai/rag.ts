import {
  DAY_MS,
  latestWeight,
  recentExercise,
  recentFood,
  recentMealPlans,
  recentReports,
  recentSleep,
  recentWater,
  recentWeight,
  sumCaloriesToday,
  sumWaterToday,
} from '../db/repositories/health';

/**
 * On-device Retrieval-Augmented Generation.
 *
 * Retrieval runs ENTIRELY locally against the SQLite health tables — no
 * embeddings server, no network. We turn each health record into a short
 * text "snippet", score snippets by keyword overlap with the user's question
 * plus a recency boost, and assemble the top snippets into a token-budgeted
 * context block for the prompt.
 *
 * Because inference is also local, personal health data never leaves the
 * device even when this context is attached.
 */

export interface Snippet {
  text: string;
  /** ms timestamp used for recency scoring. */
  at: number;
  /** category tag, for light query-type matching. */
  tags: string[];
}

const STOPWORDS = new Set([
  'the', 'a', 'an', 'is', 'are', 'was', 'were', 'be', 'been', 'to', 'of', 'in', 'on', 'for',
  'and', 'or', 'my', 'me', 'i', 'how', 'what', 'when', 'did', 'do', 'does', 'much', 'many',
  'have', 'has', 'had', 'this', 'that', 'it', 'you', 'your', 'can', 'could', 'should', 'would',
  'about', 'with', 'last', 'today', 'yesterday', 'week', 'show', 'tell',
]);

function tokenize(s: string): string[] {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 1 && !STOPWORDS.has(w));
}

function fmtDate(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10);
}

/** Pulls recent records from every table and flattens them to snippets. */
export async function collectSnippets(): Promise<Snippet[]> {
  const [food, water, weight, exercise, sleep, reports, plans] = await Promise.all([
    recentFood(14 * DAY_MS, 60),
    recentWater(7 * DAY_MS, 100),
    recentWeight(180 * DAY_MS, 60),
    recentExercise(21 * DAY_MS, 60),
    recentSleep(21 * DAY_MS, 40),
    recentReports(15),
    recentMealPlans(15),
  ]);

  const snippets: Snippet[] = [];

  for (const f of food) {
    const macros = [
      f.calories != null ? `${Math.round(f.calories)} kcal` : null,
      f.protein_g != null ? `${f.protein_g}g protein` : null,
      f.carbs_g != null ? `${f.carbs_g}g carbs` : null,
      f.fat_g != null ? `${f.fat_g}g fat` : null,
    ].filter(Boolean).join(', ');
    snippets.push({
      text: `[${fmtDate(f.logged_at)}] Food (${f.meal ?? 'meal'}): ${f.name}${macros ? ` — ${macros}` : ''}`,
      at: f.logged_at,
      tags: ['food', 'calorie', 'diet', 'meal', 'eat', 'nutrition'],
    });
  }

  for (const w of water) {
    snippets.push({
      text: `[${fmtDate(w.logged_at)}] Water: ${Math.round(w.amount_ml)} ml`,
      at: w.logged_at,
      tags: ['water', 'hydration', 'drink'],
    });
  }

  for (const w of weight) {
    snippets.push({
      text: `[${fmtDate(w.logged_at)}] Weight: ${w.weight_kg} kg${w.note ? ` (${w.note})` : ''}`,
      at: w.logged_at,
      tags: ['weight', 'mass', 'kg', 'bmi'],
    });
  }

  for (const e of exercise) {
    const bits = [
      e.duration_min != null ? `${e.duration_min} min` : null,
      e.calories != null ? `${Math.round(e.calories)} kcal burned` : null,
    ].filter(Boolean).join(', ');
    snippets.push({
      text: `[${fmtDate(e.logged_at)}] Exercise: ${e.activity}${bits ? ` — ${bits}` : ''}`,
      at: e.logged_at,
      tags: ['exercise', 'workout', 'activity', 'training', 'steps', 'run'],
    });
  }

  for (const s of sleep) {
    snippets.push({
      text: `[${fmtDate(s.logged_at)}] Sleep: ${s.hours} h${s.quality != null ? `, quality ${s.quality}/5` : ''}`,
      at: s.logged_at,
      tags: ['sleep', 'rest', 'bed', 'nap'],
    });
  }

  for (const r of reports) {
    const when = r.report_date ?? r.logged_at;
    snippets.push({
      text: `[${fmtDate(when)}] Health report: ${r.title}${r.summary ? ` — ${r.summary}` : ''}`,
      at: when,
      tags: ['report', 'lab', 'result', 'test', 'checkup', 'doctor'],
    });
  }

  for (const p of plans) {
    const when = p.for_date ?? p.logged_at;
    snippets.push({
      text: `[${fmtDate(when)}] Meal plan: ${p.title}${p.details ? ` — ${p.details}` : ''}`,
      at: when,
      tags: ['meal', 'plan', 'diet', 'menu', 'food'],
    });
  }

  return snippets;
}

/** Scores a snippet against the tokenized query (keyword overlap + recency). */
function score(snippet: Snippet, queryTokens: string[], now: number): number {
  const haystack = `${snippet.text.toLowerCase()} ${snippet.tags.join(' ')}`;
  let overlap = 0;
  for (const t of queryTokens) {
    if (haystack.includes(t)) overlap += 1;
  }
  // Recency: decays over ~30 days.
  const ageDays = (now - snippet.at) / DAY_MS;
  const recency = Math.max(0, 1 - ageDays / 30);
  return overlap * 2 + recency;
}

export interface RagResult {
  /** Assembled context block (may be empty). */
  context: string;
  /** How many snippets were included. */
  used: number;
}

/**
 * Retrieves the most relevant health snippets for `query` and formats them
 * into a compact context block under `charBudget` characters.
 */
export async function retrieveHealthContext(query: string, charBudget = 1400): Promise<RagResult> {
  const snippets = await collectSnippets();
  if (snippets.length === 0) return { context: '', used: 0 };

  const now = Date.now();
  const queryTokens = tokenize(query);

  // If the query has no meaningful keywords, fall back to most-recent records.
  const ranked = [...snippets].sort((a, b) => {
    if (queryTokens.length === 0) return b.at - a.at;
    return score(b, queryTokens, now) - score(a, queryTokens, now);
  });

  const lines: string[] = [];
  let budget = charBudget;
  for (const s of ranked) {
    if (s.text.length + 1 > budget) continue;
    lines.push(s.text);
    budget -= s.text.length + 1;
    if (lines.length >= 20) break;
  }

  // Always prepend a quick daily rollup so "today" questions are grounded.
  const [kcalToday, waterToday, latest] = await Promise.all([
    sumCaloriesToday(),
    sumWaterToday(),
    latestWeight(),
  ]);
  const rollup =
    `Today so far: ${Math.round(kcalToday)} kcal logged, ${Math.round(waterToday)} ml water.` +
    (latest ? ` Latest weight: ${latest.weight_kg} kg.` : '');

  const context = [rollup, ...lines].join('\n');
  return { context, used: lines.length };
}
