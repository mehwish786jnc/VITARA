import { getDb } from '../database';

/** Local conversation + message persistence for the assistant. */

export type Role = 'system' | 'user' | 'assistant';
export type MessageSource = 'llm' | 'fallback' | null;

export interface ConversationRow {
  id: number;
  title: string | null;
  created_at: number;
  updated_at: number;
}

export interface MessageRow {
  id: number;
  conversation_id: number;
  role: Role;
  content: string;
  source: MessageSource;
  created_at: number;
}

export async function createConversation(title?: string): Promise<number> {
  const db = await getDb();
  const now = Date.now();
  const r = await db.runAsync(
    `INSERT INTO conversations (title, created_at, updated_at) VALUES (?, ?, ?)`,
    title ?? null,
    now,
    now,
  );
  return r.lastInsertRowId;
}

export async function listConversations(): Promise<ConversationRow[]> {
  const db = await getDb();
  return db.getAllAsync<ConversationRow>(
    `SELECT * FROM conversations ORDER BY updated_at DESC`,
  );
}

export async function getMessages(conversationId: number): Promise<MessageRow[]> {
  const db = await getDb();
  return db.getAllAsync<MessageRow>(
    `SELECT * FROM messages WHERE conversation_id = ? ORDER BY created_at ASC`,
    conversationId,
  );
}

export async function addMessage(
  conversationId: number,
  role: Role,
  content: string,
  source: MessageSource = null,
): Promise<number> {
  const db = await getDb();
  const now = Date.now();
  const r = await db.runAsync(
    `INSERT INTO messages (conversation_id, role, content, source, created_at)
     VALUES (?, ?, ?, ?, ?)`,
    conversationId,
    role,
    content,
    source,
    now,
  );
  await db.runAsync(`UPDATE conversations SET updated_at = ? WHERE id = ?`, now, conversationId);

  // Auto-title a new conversation from its first user message.
  if (role === 'user') {
    const conv = await db.getFirstAsync<ConversationRow>(
      `SELECT * FROM conversations WHERE id = ?`,
      conversationId,
    );
    if (conv && !conv.title) {
      const title = content.trim().slice(0, 50);
      await db.runAsync(`UPDATE conversations SET title = ? WHERE id = ?`, title, conversationId);
    }
  }
  return r.lastInsertRowId;
}

export async function deleteConversation(conversationId: number): Promise<void> {
  const db = await getDb();
  // messages cascade via FK (PRAGMA foreign_keys = ON)
  await db.runAsync(`DELETE FROM conversations WHERE id = ?`, conversationId);
}
