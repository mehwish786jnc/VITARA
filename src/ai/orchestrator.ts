import { fallbackRespond } from './fallbackAssistant';
import { generate, isModelLoaded, loadModel } from './llmService';
import { getSelectedModel } from './modelManager';
import { buildPrompt } from './prompt';
import type { ChatMessage, GenerationToken } from './types';

/**
 * Routes a single user turn to the best available responder:
 *
 *   1. If a model is downloaded + selected → ensure it's loaded, then run the
 *      LLM with RAG-assembled context (streaming).
 *   2. Otherwise → the deterministic rule-based fallback assistant.
 *
 * Never reaches for a paid/cloud service. If no LLM is available, it degrades
 * gracefully to the local fallback — disclosed to the UI via `source`.
 */

export type ResponderSource = 'llm' | 'fallback';

export interface RespondArgs {
  userMessage: string;
  history: ChatMessage[];
  shareHealthContext: boolean;
  onToken?: (t: GenerationToken) => void;
}

export interface RespondResult {
  text: string;
  source: ResponderSource;
}

export async function respond(args: RespondArgs): Promise<RespondResult> {
  const selected = await getSelectedModel();

  if (!selected) {
    const r = await fallbackRespond(args.userMessage);
    // Emit the whole fallback reply as one "token" so the UI can reuse its
    // streaming renderer uniformly.
    args.onToken?.({ token: r.text, done: false });
    args.onToken?.({ token: '', done: true });
    return { text: r.text, source: 'fallback' };
  }

  try {
    if (!isModelLoaded()) {
      await loadModel(selected.filePath);
    }
    const messages = await buildPrompt({
      userMessage: args.userMessage,
      history: args.history,
      shareHealthContext: args.shareHealthContext,
    });
    const text = await generate(messages, { onToken: args.onToken });
    return { text, source: 'llm' };
  } catch (err) {
    // Model failed to load/generate (e.g. OOM) — degrade to the local
    // fallback rather than failing the turn.
    const r = await fallbackRespond(args.userMessage);
    const prefix =
      "(The on-device model couldn't run this turn, so I'm answering in offline mode.)\n\n";
    const text = prefix + r.text;
    args.onToken?.({ token: text, done: false });
    args.onToken?.({ token: '', done: true });
    return { text, source: 'fallback' };
  }
}
