import { initLlama, type LlamaContext } from 'llama.rn';
import { getDeviceProfile } from './deviceCapabilities';
import type { ChatMessage, GenerationToken, LoadStatus } from './types';

/**
 * Thin wrapper around llama.rn (llama.cpp) owning the single loaded context.
 *
 * All inference is on-device. No network, no API key. The `stop()` method
 * aborts an in-flight completion so the UI's Stop button is instant.
 */

interface LlmServiceState {
  status: LoadStatus;
  loadedModelPath: string | null;
  error: string | null;
}

let context: LlamaContext | null = null;
let generating = false;

const state: LlmServiceState = {
  status: 'unloaded',
  loadedModelPath: null,
  error: null,
};

type StatusListener = (s: LlmServiceState) => void;
const listeners = new Set<StatusListener>();

function setState(patch: Partial<LlmServiceState>): void {
  Object.assign(state, patch);
  for (const l of listeners) l({ ...state });
}

export function subscribeLlmStatus(l: StatusListener): () => void {
  listeners.add(l);
  l({ ...state });
  return () => listeners.delete(l);
}

export function getLlmState(): Readonly<LlmServiceState> {
  return { ...state };
}

export function isModelLoaded(): boolean {
  return context !== null && state.status === 'ready';
}

/** Loads a GGUF model into a llama.cpp context. Unloads any previous one. */
export async function loadModel(
  filePath: string,
  opts?: { contextLength?: number; gpuLayers?: number },
): Promise<void> {
  if (state.loadedModelPath === filePath && state.status === 'ready') return;

  await unloadModel();
  setState({ status: 'loading', error: null, loadedModelPath: filePath });

  try {
    const profile = await getDeviceProfile();
    // Keep context modest on low-RAM devices to protect against OOM.
    const defaultCtx = profile.totalRamMb >= 6144 ? 4096 : profile.totalRamMb >= 4096 ? 2048 : 1024;

    context = await initLlama({
      model: filePath,
      n_ctx: opts?.contextLength ?? defaultCtx,
      // CPU-only by default for broad compatibility; callers may offload layers.
      n_gpu_layers: opts?.gpuLayers ?? 0,
      // Reasonable thread count without starving the UI thread.
      n_threads: 4,
    });

    setState({ status: 'ready' });
  } catch (err) {
    context = null;
    setState({
      status: 'error',
      loadedModelPath: null,
      error: err instanceof Error ? err.message : String(err),
    });
    throw err;
  }
}

export async function unloadModel(): Promise<void> {
  if (generating) await stopGeneration();
  if (context) {
    try {
      await context.release();
    } catch {
      /* ignore */
    }
    context = null;
  }
  setState({ status: 'unloaded', loadedModelPath: null });
}

export interface GenerateOptions {
  onToken?: (t: GenerationToken) => void;
  maxTokens?: number;
  temperature?: number;
  stopSequences?: string[];
}

/**
 * Runs a chat completion. Passes `messages` to llama.rn, which applies the
 * model's built-in chat template. Streams tokens via `onToken` and resolves
 * with the full text.
 */
export async function generate(messages: ChatMessage[], opts: GenerateOptions = {}): Promise<string> {
  if (!context) throw new Error('No model loaded.');
  if (generating) throw new Error('A generation is already in progress.');

  generating = true;
  let full = '';
  try {
    const result = await context.completion(
      {
        messages,
        n_predict: opts.maxTokens ?? 512,
        temperature: opts.temperature ?? 0.7,
        stop: opts.stopSequences ?? [],
      },
      (data: { token: string }) => {
        if (data?.token) {
          full += data.token;
          opts.onToken?.({ token: data.token, done: false });
        }
      },
    );
    opts.onToken?.({ token: '', done: true });
    // Prefer the library's final text if present (handles detokenization edge cases).
    return (result?.text ?? full).trim();
  } finally {
    generating = false;
  }
}

/** Aborts the in-flight completion. Safe to call when idle. */
export async function stopGeneration(): Promise<void> {
  if (context && generating) {
    try {
      await context.stopCompletion();
    } catch {
      /* ignore */
    }
  }
}

export function isGenerating(): boolean {
  return generating;
}
