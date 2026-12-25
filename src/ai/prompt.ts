import type { ChatMessage } from './types';
import { retrieveHealthContext } from './rag';

/**
 * Prompt assembly. Builds the message list sent to the LLM:
 *
 *   [system persona + safety rules]
 *   [user-approved health context]   ← only when `shareHealthContext` is true
 *   [windowed conversation history]
 *   [latest user message]
 *
 * Privacy gate: health context is injected ONLY when the user has enabled
 * context sharing. Even then, inference is local so nothing leaves the device.
 */

export const SYSTEM_PERSONA = [
  'You are Vitara, a calm, supportive on-device health companion.',
  'You run entirely on the user\'s device — private and offline.',
  '',
  'Guidelines:',
  '- Be concise, warm, and practical. Prefer short paragraphs or tight bullet lists.',
  '- Ground answers in the user\'s logged health data when it is provided below.',
  '- If data is missing, say so plainly and suggest what to log.',
  '- You are NOT a doctor. For symptoms, diagnoses, medication, or urgent concerns,',
  '  recommend consulting a qualified healthcare professional. Never claim to diagnose.',
  '- Never invent specific numbers that are not in the provided data.',
].join('\n');

/** Keep history bounded so small-context models don't overflow. */
const MAX_HISTORY_MESSAGES = 8;

export interface BuildPromptArgs {
  userMessage: string;
  history: ChatMessage[];
  shareHealthContext: boolean;
}

export async function buildPrompt(args: BuildPromptArgs): Promise<ChatMessage[]> {
  const messages: ChatMessage[] = [];

  let system = SYSTEM_PERSONA;

  if (args.shareHealthContext) {
    const { context, used } = await retrieveHealthContext(args.userMessage);
    if (used > 0 || context) {
      system +=
        '\n\n--- User\'s logged health data (private, on-device) ---\n' +
        context +
        '\n--- end of data ---\n' +
        'Use this data to answer. If the question is unrelated, you may ignore it.';
    }
  }

  messages.push({ role: 'system', content: system });

  const trimmedHistory = args.history.slice(-MAX_HISTORY_MESSAGES);
  for (const m of trimmedHistory) {
    if (m.role === 'system') continue; // we own the system message
    messages.push(m);
  }

  messages.push({ role: 'user', content: args.userMessage });
  return messages;
}
