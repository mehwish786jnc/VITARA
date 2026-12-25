import type { CatalogModel } from './types';

/**
 * Curated catalog of open-weight, quantized GGUF models from legitimate
 * sources (Hugging Face). All are freely redistributable open-weight models.
 *
 * Weights are NOT bundled — they download at runtime via the model manager.
 * Sizes are approximate; the downloader reports the real Content-Length.
 *
 * NOTE: URLs point at commonly-mirrored community GGUF repos. If a URL ever
 * breaks, update it here — nothing else in the app hardcodes a model URL.
 */

const MB = 1024 * 1024;

export const MODEL_CATALOG: CatalogModel[] = [
  {
    id: 'qwen2.5-0.5b-instruct-q4',
    name: 'Qwen2.5 0.5B Instruct',
    blurb: 'Tiny & fast. Runs on almost anything. Good for quick Q&A.',
    parameters: '0.5B',
    quant: 'Q4_K_M',
    url: 'https://huggingface.co/Qwen/Qwen2.5-0.5B-Instruct-GGUF/resolve/main/qwen2.5-0.5b-instruct-q4_k_m.gguf',
    fileName: 'qwen2.5-0.5b-instruct-q4_k_m.gguf',
    sizeBytes: 398 * MB,
    minRamMb: 1024,
    recommendedRamMb: 2048,
    chatTemplate: 'qwen',
    contextLength: 32768,
  },
  {
    id: 'llama3.2-1b-instruct-q4',
    name: 'Llama 3.2 1B Instruct',
    blurb: 'Small, capable, strong instruction-following. Great default for most phones.',
    parameters: '1B',
    quant: 'Q4_K_M',
    url: 'https://huggingface.co/bartowski/Llama-3.2-1B-Instruct-GGUF/resolve/main/Llama-3.2-1B-Instruct-Q4_K_M.gguf',
    fileName: 'Llama-3.2-1B-Instruct-Q4_K_M.gguf',
    sizeBytes: 808 * MB,
    minRamMb: 2048,
    recommendedRamMb: 3072,
    chatTemplate: 'llama3',
    contextLength: 8192,
  },
  {
    id: 'qwen2.5-1.5b-instruct-q4',
    name: 'Qwen2.5 1.5B Instruct',
    blurb: 'A step up in quality; still comfortable on mid-range devices.',
    parameters: '1.5B',
    quant: 'Q4_K_M',
    url: 'https://huggingface.co/Qwen/Qwen2.5-1.5B-Instruct-GGUF/resolve/main/qwen2.5-1.5b-instruct-q4_k_m.gguf',
    fileName: 'qwen2.5-1.5b-instruct-q4_k_m.gguf',
    sizeBytes: 986 * MB,
    minRamMb: 2560,
    recommendedRamMb: 4096,
    chatTemplate: 'qwen',
    contextLength: 32768,
  },
  {
    id: 'llama3.2-3b-instruct-q4',
    name: 'Llama 3.2 3B Instruct',
    blurb: 'Best quality here. Needs a higher-end device with ≥ 6 GB RAM.',
    parameters: '3B',
    quant: 'Q4_K_M',
    url: 'https://huggingface.co/bartowski/Llama-3.2-3B-Instruct-GGUF/resolve/main/Llama-3.2-3B-Instruct-Q4_K_M.gguf',
    fileName: 'Llama-3.2-3B-Instruct-Q4_K_M.gguf',
    sizeBytes: 2019 * MB,
    minRamMb: 4096,
    recommendedRamMb: 6144,
    chatTemplate: 'llama3',
    contextLength: 8192,
  },
];

export function getCatalogModel(id: string): CatalogModel | undefined {
  return MODEL_CATALOG.find((m) => m.id === id);
}
