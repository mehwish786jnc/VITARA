/**
 * Local SQLite schema for Vitara.
 *
 * Everything here lives on-device. Health records feed the on-device RAG
 * (see src/ai/rag.ts); conversations and model metadata support the assistant.
 * No table is ever synced to a server by this codebase.
 */

export const SCHEMA_VERSION = 1;

/** Ordered DDL statements applied on first run / migration. */
export const CREATE_STATEMENTS: string[] = [
  `CREATE TABLE IF NOT EXISTS meta (
     key   TEXT PRIMARY KEY,
     value TEXT NOT NULL
   );`,

  // ---- Health data ----------------------------------------------------
  `CREATE TABLE IF NOT EXISTS food_logs (
     id         INTEGER PRIMARY KEY AUTOINCREMENT,
     name       TEXT NOT NULL,
     meal       TEXT,                 -- breakfast | lunch | dinner | snack
     calories   REAL,
     protein_g  REAL,
     carbs_g    REAL,
     fat_g      REAL,
     logged_at  INTEGER NOT NULL      -- unix ms
   );`,

  `CREATE TABLE IF NOT EXISTS water_logs (
     id         INTEGER PRIMARY KEY AUTOINCREMENT,
     amount_ml  REAL NOT NULL,
     logged_at  INTEGER NOT NULL
   );`,

  `CREATE TABLE IF NOT EXISTS weight_logs (
     id         INTEGER PRIMARY KEY AUTOINCREMENT,
     weight_kg  REAL NOT NULL,
     note       TEXT,
     logged_at  INTEGER NOT NULL
   );`,

  `CREATE TABLE IF NOT EXISTS exercise_logs (
     id            INTEGER PRIMARY KEY AUTOINCREMENT,
     activity      TEXT NOT NULL,
     duration_min  REAL,
     calories      REAL,
     logged_at     INTEGER NOT NULL
   );`,

  `CREATE TABLE IF NOT EXISTS sleep_logs (
     id          INTEGER PRIMARY KEY AUTOINCREMENT,
     hours       REAL NOT NULL,
     quality     INTEGER,             -- 1..5
     start_at    INTEGER,
     end_at      INTEGER,
     logged_at   INTEGER NOT NULL
   );`,

  `CREATE TABLE IF NOT EXISTS health_reports (
     id          INTEGER PRIMARY KEY AUTOINCREMENT,
     title       TEXT NOT NULL,
     summary     TEXT,
     body        TEXT,
     report_date INTEGER,
     logged_at   INTEGER NOT NULL
   );`,

  `CREATE TABLE IF NOT EXISTS meal_plans (
     id          INTEGER PRIMARY KEY AUTOINCREMENT,
     title       TEXT NOT NULL,
     details     TEXT,
     for_date    INTEGER,
     logged_at   INTEGER NOT NULL
   );`,

  // ---- Assistant ------------------------------------------------------
  `CREATE TABLE IF NOT EXISTS conversations (
     id          INTEGER PRIMARY KEY AUTOINCREMENT,
     title       TEXT,
     created_at  INTEGER NOT NULL,
     updated_at  INTEGER NOT NULL
   );`,

  `CREATE TABLE IF NOT EXISTS messages (
     id              INTEGER PRIMARY KEY AUTOINCREMENT,
     conversation_id INTEGER NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
     role            TEXT NOT NULL,   -- system | user | assistant
     content         TEXT NOT NULL,
     source          TEXT,            -- llm | fallback
     created_at      INTEGER NOT NULL
   );`,

  `CREATE TABLE IF NOT EXISTS models (
     id          TEXT PRIMARY KEY,    -- catalog id
     file_path   TEXT NOT NULL,
     size_bytes  INTEGER,
     installed_at INTEGER NOT NULL,
     selected    INTEGER NOT NULL DEFAULT 0
   );`,

  // ---- Indexes --------------------------------------------------------
  `CREATE INDEX IF NOT EXISTS idx_food_logged   ON food_logs(logged_at);`,
  `CREATE INDEX IF NOT EXISTS idx_water_logged  ON water_logs(logged_at);`,
  `CREATE INDEX IF NOT EXISTS idx_weight_logged ON weight_logs(logged_at);`,
  `CREATE INDEX IF NOT EXISTS idx_ex_logged     ON exercise_logs(logged_at);`,
  `CREATE INDEX IF NOT EXISTS idx_sleep_logged  ON sleep_logs(logged_at);`,
  `CREATE INDEX IF NOT EXISTS idx_msg_conv      ON messages(conversation_id, created_at);`,
];
