import * as SQLite from 'expo-sqlite';
import { CREATE_STATEMENTS, SCHEMA_VERSION } from './schema';

/**
 * Single shared SQLite connection for the whole app.
 *
 * Uses expo-sqlite's async API. All data is local to the device.
 */

let _db: SQLite.SQLiteDatabase | null = null;
let _initializing: Promise<SQLite.SQLiteDatabase> | null = null;

const DB_NAME = 'vitara.db';

async function openAndMigrate(): Promise<SQLite.SQLiteDatabase> {
  const db = await SQLite.openDatabaseAsync(DB_NAME);

  // Pragmas: enforce FKs (for ON DELETE CASCADE) and use WAL for concurrency.
  await db.execAsync('PRAGMA journal_mode = WAL;');
  await db.execAsync('PRAGMA foreign_keys = ON;');

  // Apply schema. Each statement is idempotent (IF NOT EXISTS).
  for (const stmt of CREATE_STATEMENTS) {
    await db.execAsync(stmt);
  }

  // Record schema version for future migrations.
  await db.runAsync(
    `INSERT INTO meta (key, value) VALUES ('schema_version', ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value;`,
    String(SCHEMA_VERSION),
  );

  return db;
}

/** Returns the shared DB, initializing (and migrating) it once. */
export async function getDb(): Promise<SQLite.SQLiteDatabase> {
  if (_db) return _db;
  if (!_initializing) {
    _initializing = openAndMigrate().then((db) => {
      _db = db;
      return db;
    });
  }
  return _initializing;
}

/** Convenience for app bootstrap so the first query isn't slow. */
export async function initDatabase(): Promise<void> {
  await getDb();
}
