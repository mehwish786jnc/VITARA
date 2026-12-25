import { create } from 'zustand';
import {
  addMessage,
  createConversation,
  getMessages,
  type MessageRow,
} from '../db/repositories/conversations';
import { respond, type ResponderSource } from '../ai/orchestrator';
import { stopGeneration } from '../ai/llmService';
import type { ChatMessage } from '../ai/types';

export interface UiMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  source?: ResponderSource;
  streaming?: boolean;
}

interface AssistantState {
  conversationId: number | null;
  messages: UiMessage[];
  sending: boolean;
  shareHealthContext: boolean;

  init: () => Promise<void>;
  setShareHealthContext: (v: boolean) => void;
  send: (text: string) => Promise<void>;
  stop: () => Promise<void>;
  reset: () => Promise<void>;
}

function toChatHistory(messages: UiMessage[]): ChatMessage[] {
  return messages
    .filter((m) => !m.streaming)
    .map((m) => ({ role: m.role, content: m.content }));
}

let uidCounter = 0;
const uid = () => `m${Date.now()}_${uidCounter++}`;

export const useAssistant = create<AssistantState>((set, get) => ({
  conversationId: null,
  messages: [],
  sending: false,
  shareHealthContext: true,

  init: async () => {
    if (get().conversationId != null) return;
    const id = await createConversation();
    const rows: MessageRow[] = await getMessages(id);
    set({
      conversationId: id,
      messages: rows
        .filter((r) => r.role !== 'system')
        .map((r) => ({
          id: `db${r.id}`,
          role: r.role as 'user' | 'assistant',
          content: r.content,
          source: (r.source as ResponderSource) ?? undefined,
        })),
    });
  },

  setShareHealthContext: (v) => set({ shareHealthContext: v }),

  send: async (text) => {
    const trimmed = text.trim();
    if (!trimmed || get().sending) return;

    let convId = get().conversationId;
    if (convId == null) {
      convId = await createConversation();
      set({ conversationId: convId });
    }

    const history = toChatHistory(get().messages);

    const userMsg: UiMessage = { id: uid(), role: 'user', content: trimmed };
    const assistantId = uid();
    const assistantMsg: UiMessage = {
      id: assistantId,
      role: 'assistant',
      content: '',
      streaming: true,
    };
    set({ messages: [...get().messages, userMsg, assistantMsg], sending: true });

    await addMessage(convId, 'user', trimmed);

    try {
      const result = await respond({
        userMessage: trimmed,
        history,
        shareHealthContext: get().shareHealthContext,
        onToken: ({ token, done }) => {
          if (done) return;
          set({
            messages: get().messages.map((m) =>
              m.id === assistantId ? { ...m, content: m.content + token } : m,
            ),
          });
        },
      });

      set({
        messages: get().messages.map((m) =>
          m.id === assistantId
            ? { ...m, content: result.text, source: result.source, streaming: false }
            : m,
        ),
        sending: false,
      });
      await addMessage(convId, 'assistant', result.text, result.source);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Something went wrong.';
      set({
        messages: get().messages.map((m) =>
          m.id === assistantId
            ? { ...m, content: `⚠️ ${msg}`, streaming: false }
            : m,
        ),
        sending: false,
      });
    }
  },

  stop: async () => {
    await stopGeneration();
    set({
      sending: false,
      messages: get().messages.map((m) => (m.streaming ? { ...m, streaming: false } : m)),
    });
  },

  reset: async () => {
    const id = await createConversation();
    set({ conversationId: id, messages: [], sending: false });
  },
}));
