import { create } from 'zustand';
import { assessCatalog, getDeviceProfile, recommendModel } from '../ai/deviceCapabilities';
import {
  cancelDownload,
  deleteModel,
  downloadModel,
  getSelectedModel,
  listInstalled,
  selectModel,
  totalModelStorageBytes,
} from '../ai/modelManager';
import { loadModel, subscribeLlmStatus, unloadModel } from '../ai/llmService';
import type {
  DeviceProfile,
  DownloadProgress,
  InstalledModel,
  LoadStatus,
  ModelAssessment,
} from '../ai/types';

interface ModelState {
  profile: DeviceProfile | null;
  assessments: ModelAssessment[];
  recommendedId: string | null;
  installed: InstalledModel[];
  selectedId: string | null;
  storageBytes: number;
  loadStatus: LoadStatus;
  loadError: string | null;
  /** Keyed by model id. */
  downloads: Record<string, DownloadProgress>;

  refresh: () => Promise<void>;
  startDownload: (modelId: string) => Promise<void>;
  cancel: (modelId: string) => Promise<void>;
  remove: (modelId: string) => Promise<void>;
  select: (modelId: string) => Promise<void>;
  activate: (modelId: string) => Promise<void>;
}

let statusSubscribed = false;

export const useModels = create<ModelState>((set, get) => ({
  profile: null,
  assessments: [],
  recommendedId: null,
  installed: [],
  selectedId: null,
  storageBytes: 0,
  loadStatus: 'unloaded',
  loadError: null,
  downloads: {},

  refresh: async () => {
    if (!statusSubscribed) {
      statusSubscribed = true;
      subscribeLlmStatus((s) => set({ loadStatus: s.status, loadError: s.error }));
    }
    const [profile, assessments, rec, installed, selected, storageBytes] = await Promise.all([
      getDeviceProfile(),
      assessCatalog(),
      recommendModel(),
      listInstalled(),
      getSelectedModel(),
      totalModelStorageBytes(),
    ]);
    set({
      profile,
      assessments,
      recommendedId: rec?.model.id ?? null,
      installed,
      selectedId: selected?.id ?? null,
      storageBytes,
    });
  },

  startDownload: async (modelId) => {
    set({
      downloads: {
        ...get().downloads,
        [modelId]: { modelId, phase: 'downloading', receivedBytes: 0, totalBytes: 0, fraction: 0 },
      },
    });
    try {
      await downloadModel(modelId, (p) => {
        set({ downloads: { ...get().downloads, [modelId]: p } });
      });
    } catch {
      // progress listener already recorded the error phase
    } finally {
      await get().refresh();
    }
  },

  cancel: async (modelId) => {
    await cancelDownload(modelId);
    const next = { ...get().downloads };
    delete next[modelId];
    set({ downloads: next });
    await get().refresh();
  },

  remove: async (modelId) => {
    if (get().selectedId === modelId) await unloadModel();
    await deleteModel(modelId);
    await get().refresh();
  },

  select: async (modelId) => {
    await selectModel(modelId);
    await get().refresh();
  },

  // Select AND load into memory so the next chat turn is instant.
  activate: async (modelId) => {
    await selectModel(modelId);
    const selected = await getSelectedModel();
    if (selected) {
      try {
        await loadModel(selected.filePath);
      } catch {
        /* status store reflects the error */
      }
    }
    await get().refresh();
  },
}));
