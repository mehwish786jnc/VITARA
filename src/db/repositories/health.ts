import { getDb } from '../database';

/**
 * Typed data access for health records. Pure local reads/writes.
 * These rows are the corpus the on-device RAG retrieves from.
 */

// ---- Domain types -----------------------------------------------------

export interface FoodLog {
  id: number;
  name: string;
  meal: string | null;
  calories: number | null;
  protein_g: number | null;
  carbs_g: number | null;
  fat_g: number | null;
  logged_at: number;
}

export interface WaterLog {
  id: number;
  amount_ml: number;
  logged_at: number;
}

export interface WeightLog {
  id: number;
  weight_kg: number;
  note: string | null;
  logged_at: number;
}

export interface ExerciseLog {
  id: number;
  activity: string;
  duration_min: number | null;
  calories: number | null;
  logged_at: number;
}

export interface SleepLog {
  id: number;
  hours: number;
  quality: number | null;
  start_at: number | null;
  end_at: number | null;
  logged_at: number;
}

export interface HealthReport {
  id: number;
  title: string;
  summary: string | null;
  body: string | null;
  report_date: number | null;
  logged_at: number;
}

export interface MealPlan {
  id: number;
  title: string;
  details: string | null;
  for_date: number | null;
  logged_at: number;
}

export const DAY_MS = 24 * 60 * 60 * 1000;

// ---- Writes -----------------------------------------------------------

export async function addFood(input: Omit<FoodLog, 'id' | 'logged_at'> & { logged_at?: number }): Promise<number> {
  const db = await getDb();
  const r = await db.runAsync(
    `INSERT INTO food_logs (name, meal, calories, protein_g, carbs_g, fat_g, logged_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    input.name,
    input.meal ?? null,
    input.calories ?? null,
    input.protein_g ?? null,
    input.carbs_g ?? null,
    input.fat_g ?? null,
    input.logged_at ?? Date.now(),
  );
  return r.lastInsertRowId;
}

export async function addWater(amount_ml: number, logged_at = Date.now()): Promise<number> {
  const db = await getDb();
  const r = await db.runAsync(
    `INSERT INTO water_logs (amount_ml, logged_at) VALUES (?, ?)`,
    amount_ml,
    logged_at,
  );
  return r.lastInsertRowId;
}

export async function addWeight(weight_kg: number, note: string | null = null, logged_at = Date.now()): Promise<number> {
  const db = await getDb();
  const r = await db.runAsync(
    `INSERT INTO weight_logs (weight_kg, note, logged_at) VALUES (?, ?, ?)`,
    weight_kg,
    note,
    logged_at,
  );
  return r.lastInsertRowId;
}

export async function addExercise(input: Omit<ExerciseLog, 'id' | 'logged_at'> & { logged_at?: number }): Promise<number> {
  const db = await getDb();
  const r = await db.runAsync(
    `INSERT INTO exercise_logs (activity, duration_min, calories, logged_at) VALUES (?, ?, ?, ?)`,
    input.activity,
    input.duration_min ?? null,
    input.calories ?? null,
    input.logged_at ?? Date.now(),
  );
  return r.lastInsertRowId;
}

export async function addSleep(input: Omit<SleepLog, 'id' | 'logged_at'> & { logged_at?: number }): Promise<number> {
  const db = await getDb();
  const r = await db.runAsync(
    `INSERT INTO sleep_logs (hours, quality, start_at, end_at, logged_at) VALUES (?, ?, ?, ?, ?)`,
    input.hours,
    input.quality ?? null,
    input.start_at ?? null,
    input.end_at ?? null,
    input.logged_at ?? Date.now(),
  );
  return r.lastInsertRowId;
}

// ---- Reads ------------------------------------------------------------

async function recent<T>(table: string, sinceMs: number, limit: number): Promise<T[]> {
  const db = await getDb();
  return db.getAllAsync<T>(
    `SELECT * FROM ${table} WHERE logged_at >= ? ORDER BY logged_at DESC LIMIT ?`,
    Date.now() - sinceMs,
    limit,
  );
}

export const recentFood = (sinceMs = 7 * DAY_MS, limit = 100) => recent<FoodLog>('food_logs', sinceMs, limit);
export const recentWater = (sinceMs = 7 * DAY_MS, limit = 200) => recent<WaterLog>('water_logs', sinceMs, limit);
export const recentWeight = (sinceMs = 90 * DAY_MS, limit = 100) => recent<WeightLog>('weight_logs', sinceMs, limit);
export const recentExercise = (sinceMs = 14 * DAY_MS, limit = 100) => recent<ExerciseLog>('exercise_logs', sinceMs, limit);
export const recentSleep = (sinceMs = 14 * DAY_MS, limit = 60) => recent<SleepLog>('sleep_logs', sinceMs, limit);

export async function recentReports(limit = 20): Promise<HealthReport[]> {
  const db = await getDb();
  return db.getAllAsync<HealthReport>(
    `SELECT * FROM health_reports ORDER BY COALESCE(report_date, logged_at) DESC LIMIT ?`,
    limit,
  );
}

export async function recentMealPlans(limit = 20): Promise<MealPlan[]> {
  const db = await getDb();
  return db.getAllAsync<MealPlan>(
    `SELECT * FROM meal_plans ORDER BY COALESCE(for_date, logged_at) DESC LIMIT ?`,
    limit,
  );
}

// ---- Aggregates used by dashboard + fallback assistant ---------------

export async function sumWaterToday(): Promise<number> {
  const db = await getDb();
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);
  const row = await db.getFirstAsync<{ total: number | null }>(
    `SELECT SUM(amount_ml) AS total FROM water_logs WHERE logged_at >= ?`,
    startOfDay.getTime(),
  );
  return row?.total ?? 0;
}

export async function sumCaloriesToday(): Promise<number> {
  const db = await getDb();
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);
  const row = await db.getFirstAsync<{ total: number | null }>(
    `SELECT SUM(calories) AS total FROM food_logs WHERE logged_at >= ?`,
    startOfDay.getTime(),
  );
  return row?.total ?? 0;
}

export async function latestWeight(): Promise<WeightLog | null> {
  const db = await getDb();
  const row = await db.getFirstAsync<WeightLog>(
    `SELECT * FROM weight_logs ORDER BY logged_at DESC LIMIT 1`,
  );
  return row ?? null;
}
