/** Shared AI types. */

export type ChatRole = 'system' | 'user' | 'assistant';

export interface ChatMessage {
  role: ChatRole;
  content: string;
}

/** Quantization labels we surface to users. */
export type Quant = 'Q2_K' | 'Q3_K_M' | 'Q4_K_M' | 'Q5_K_M' | 'Q6_K' | 'Q8_0';

/** Rough performance tier for the device-model pairing. */
export type PerfTier = 'fast' | 'moderate' | 'slow' | 'very-slow';

/** A model entry in the curated catalog (metadata only — weights download at runtime). */
export interface CatalogModel {
  id: string;
  name: string;
  /** Short one-liner shown in the manager. */
  blurb: string;
  parameters: string; // e.g. "1.1B", "3B"
  quant: Quant;
  /** Direct GGUF download URL from a legitimate open-weight source. */
  url: string;
  /** File name on disk. */
  fileName: string;
  /** Download size in bytes (approx). */
  sizeBytes: number;
  /** Minimum device RAM to attempt loading, in MB. */
  minRamMb: number;
  /** Recommended device RAM for a comfortable experience, in MB. */
  recommendedRamMb: number;
  /** Chat template family, used to format prompts for this model. */
  chatTemplate: 'chatml' | 'llama3' | 'gemma' | 'phi3' | 'qwen';
  /** Context window the model was trained for. */
  contextLength: number;
}

/** Whether the current device can run a given catalog model. */
export type Runnability = 'runnable' | 'tight' | 'unsupported';

export interface DeviceProfile {
  totalRamMb: number;
  /** True when we have a real RAM reading (vs. a conservative guess). */
  ramKnown: boolean;
  supportedAbis: string[];
  is64Bit: boolean;
  deviceName: string | null;
  /** When false, no catalog model should be offered; use the fallback assistant. */
  canRunLlmAtAll: boolean;
}

export interface ModelAssessment {
  model: CatalogModel;
  runnability: Runnability;
  perf: PerfTier;
  /** Human-readable reason, e.g. "Needs ~2.3 GB RAM; device has 3 GB". */
  note: string;
}

/** Status of a model on this device. */
export interface InstalledModel {
  id: string;
  filePath: string;
  sizeBytes: number;
  installedAt: number;
  selected: boolean;
}

export type DownloadPhase = 'idle' | 'downloading' | 'paused' | 'verifying' | 'done' | 'error' | 'canceled';

export interface DownloadProgress {
  modelId: string;
  phase: DownloadPhase;
  receivedBytes: number;
  totalBytes: number;
  /** 0..1 */
  fraction: number;
  error?: string;
}

export type LoadStatus = 'unloaded' | 'loading' | 'ready' | 'error';

/** A single streamed token/update from the LLM. */
export interface GenerationToken {
  token: string;
  done: boolean;
}
