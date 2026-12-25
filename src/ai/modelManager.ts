import * as FileSystem from 'expo-file-system';
import { getDb } from '../db/database';
import { getCatalogModel } from './modelCatalog';
import type { CatalogModel, DownloadProgress, InstalledModel } from './types';

/**
 * Model lifecycle: download (with live progress, pause/resume/cancel),
 * list installed, select, and delete. Weights live under the app's document
 * directory and are never bundled or synced.
 */

const MODELS_DIR = `${FileSystem.documentDirectory}models/`;

async function ensureDir(): Promise<void> {
  const info = await FileSystem.getInfoAsync(MODELS_DIR);
  if (!info.exists) {
    await FileSystem.makeDirectoryAsync(MODELS_DIR, { intermediates: true });
  }
}

export function modelFilePath(model: CatalogModel): string {
  return `${MODELS_DIR}${model.fileName}`;
}

// Track active downloads so the UI can pause/cancel them.
const active = new Map<string, FileSystem.DownloadResumable>();

export type ProgressListener = (p: DownloadProgress) => void;

/**
 * Starts (or resumes) a download. Calls `onProgress` continuously, and
 * verifies the file is non-empty before recording it as installed.
 */
export async function downloadModel(
  modelId: string,
  onProgress: ProgressListener,
): Promise<InstalledModel> {
  const model = getCatalogModel(modelId);
  if (!model) throw new Error(`Unknown model: ${modelId}`);
  await ensureDir();

  const dest = modelFilePath(model);
  let lastTotal = model.sizeBytes;

  const emit = (patch: Partial<DownloadProgress>): void => {
    const received = patch.receivedBytes ?? 0;
    const total = patch.totalBytes ?? lastTotal;
    onProgress({
      modelId,
      phase: patch.phase ?? 'downloading',
      receivedBytes: received,
      totalBytes: total,
      fraction: total > 0 ? Math.min(1, received / total) : 0,
      error: patch.error,
    });
  };

  const resumable = FileSystem.createDownloadResumable(
    model.url,
    dest,
    {},
    (d) => {
      lastTotal = d.totalBytesExpectedToWrite > 0 ? d.totalBytesExpectedToWrite : lastTotal;
      emit({
        phase: 'downloading',
        receivedBytes: d.totalBytesWritten,
        totalBytes: lastTotal,
      });
    },
  );
  active.set(modelId, resumable);

  try {
    emit({ phase: 'downloading', receivedBytes: 0, totalBytes: lastTotal });
    const result = await resumable.downloadAsync();
    active.delete(modelId);

    if (!result) {
      // downloadAsync resolves undefined when paused/canceled.
      emit({ phase: 'canceled', receivedBytes: 0, totalBytes: lastTotal });
      throw new Error('Download was canceled or paused.');
    }

    // Verify.
    emit({ phase: 'verifying', receivedBytes: lastTotal, totalBytes: lastTotal });
    const info = await FileSystem.getInfoAsync(dest, { size: true });
    const size = info.exists ? (info.size ?? 0) : 0;
    if (!info.exists || size <= 0) {
      await safeDelete(dest);
      throw new Error('Downloaded file is empty or missing.');
    }

    const installed = await recordInstalled(model, dest, size);
    emit({ phase: 'done', receivedBytes: size, totalBytes: size });
    return installed;
  } catch (err) {
    active.delete(modelId);
    emit({
      phase: 'error',
      receivedBytes: 0,
      totalBytes: lastTotal,
      error: err instanceof Error ? err.message : String(err),
    });
    throw err;
  }
}

/** Pauses an in-flight download; the partial file is kept for resuming. */
export async function pauseDownload(modelId: string): Promise<void> {
  const r = active.get(modelId);
  if (r) await r.pauseAsync();
}

/** Cancels an in-flight download and deletes the partial file. */
export async function cancelDownload(modelId: string): Promise<void> {
  const r = active.get(modelId);
  if (r) {
    try {
      await r.pauseAsync();
    } catch {
      /* ignore */
    }
    active.delete(modelId);
  }
  const model = getCatalogModel(modelId);
  if (model) await safeDelete(modelFilePath(model));
}

async function safeDelete(path: string): Promise<void> {
  try {
    await FileSystem.deleteAsync(path, { idempotent: true });
  } catch {
    /* ignore */
  }
}

// ---- DB-backed install registry --------------------------------------

async function recordInstalled(model: CatalogModel, filePath: string, size: number): Promise<InstalledModel> {
  const db = await getDb();
  const now = Date.now();
  await db.runAsync(
    `INSERT INTO models (id, file_path, size_bytes, installed_at, selected)
     VALUES (?, ?, ?, ?, 0)
     ON CONFLICT(id) DO UPDATE SET file_path = excluded.file_path,
                                   size_bytes = excluded.size_bytes,
                                   installed_at = excluded.installed_at`,
    model.id,
    filePath,
    size,
    now,
  );
  // Auto-select if nothing is selected yet.
  const anySelected = await db.getFirstAsync<{ c: number }>(
    `SELECT COUNT(*) AS c FROM models WHERE selected = 1`,
  );
  if (!anySelected || anySelected.c === 0) {
    await selectModel(model.id);
  }
  return { id: model.id, filePath, sizeBytes: size, installedAt: now, selected: (anySelected?.c ?? 0) === 0 };
}

export async function listInstalled(): Promise<InstalledModel[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<{
    id: string;
    file_path: string;
    size_bytes: number;
    installed_at: number;
    selected: number;
  }>(`SELECT * FROM models ORDER BY installed_at DESC`);

  // Reconcile with the filesystem: drop registry rows whose file vanished.
  const result: InstalledModel[] = [];
  for (const r of rows) {
    const info = await FileSystem.getInfoAsync(r.file_path);
    if (!info.exists) {
      await db.runAsync(`DELETE FROM models WHERE id = ?`, r.id);
      continue;
    }
    result.push({
      id: r.id,
      filePath: r.file_path,
      sizeBytes: r.size_bytes,
      installedAt: r.installed_at,
      selected: r.selected === 1,
    });
  }
  return result;
}

export async function isInstalled(modelId: string): Promise<boolean> {
  return (await listInstalled()).some((m) => m.id === modelId);
}

export async function selectModel(modelId: string): Promise<void> {
  const db = await getDb();
  await db.runAsync(`UPDATE models SET selected = 0`);
  await db.runAsync(`UPDATE models SET selected = 1 WHERE id = ?`, modelId);
}

export async function getSelectedModel(): Promise<InstalledModel | null> {
  const installed = await listInstalled();
  return installed.find((m) => m.selected) ?? installed[0] ?? null;
}

export async function deleteModel(modelId: string): Promise<void> {
  const db = await getDb();
  const row = await db.getFirstAsync<{ file_path: string; selected: number }>(
    `SELECT file_path, selected FROM models WHERE id = ?`,
    modelId,
  );
  if (row) await safeDelete(row.file_path);
  await db.runAsync(`DELETE FROM models WHERE id = ?`, modelId);

  // If we deleted the selected model, select another if one exists.
  if (row?.selected === 1) {
    const next = await db.getFirstAsync<{ id: string }>(
      `SELECT id FROM models ORDER BY installed_at DESC LIMIT 1`,
    );
    if (next) await selectModel(next.id);
  }
}

/** Total bytes used by all installed models. */
export async function totalModelStorageBytes(): Promise<number> {
  const installed = await listInstalled();
  return installed.reduce((sum, m) => sum + m.sizeBytes, 0);
}
