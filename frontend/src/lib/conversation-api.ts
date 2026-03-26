/**
 * Conversation API client wrappers.
 *
 * Preferred conversation-first contract:
 *   - createConversation      (POST   /api/conversations)
 *   - listConversations       (GET    /api/conversations)
 *   - getConversationMessages (GET    /api/conversations/:id/messages)
 *   - deleteConversation      (DELETE /api/conversations/:id)
 */

import api from './api-client';

export interface ParsedAssistantContent {
  version: 1;
  rendererVersion: 'rich-chat-v1';
  contentTypes: Array<'math' | 'chem' | 'quiz' | 'diagram'>;
  parseStatus: 'ok';
  blocks: Array<
    | { type: 'math'; mode: 'inline' | 'block'; latex: string }
    | { type: 'chem'; latex: string }
    | { type: 'quiz'; rawJson: string; isValidJson: boolean }
    | { type: 'diagram'; syntax: 'mermaid'; source: string }
  >;
}

export interface ConversationMessage {
  id: string;
  conversationId: string;
  role: 'user' | 'assistant';
  content: string;
  metadata: string | null;
  parsedContent: ParsedAssistantContent | null;
  createdAt: string;
}

export interface Conversation {
  id: string;
  userId: string;
  mode: 'deep_dive' | 'quickfire';
  grade: number;
  subjectId: string;
  topicId: string;
  title: string | null;
  endedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

type RawConversation = Conversation;

/** Create a new conversation. */
export async function createConversation(payload: {
  mode: 'deep_dive' | 'quickfire';
  subjectId: string;
  topicId?: string;
  title?: string;
}): Promise<Conversation> {
  const { data } = await api.post<RawConversation>('/conversations', payload);
  return data;
}

/** GET /api/conversations — list the authenticated user's conversations, newest first. */
export async function listConversations(params?: {
  limit?: number;
  cursor?: string;
}): Promise<Conversation[]> {
  const { data } = await api.get<RawConversation[]>('/conversations', { params });
  return data ?? [];
}

/** GET /api/conversations/:id/messages — fetch conversation messages for a conversation. */
export async function getConversationMessages(
  conversationId: string,
): Promise<ConversationMessage[]> {
  const { data } = await api.get<ConversationMessage[]>(
    `/conversations/${conversationId}/messages`,
  );
  return data ?? [];
}

/** DELETE /api/conversations/:id — remove a conversation and its messages. */
export async function deleteConversation(conversationId: string): Promise<void> {
  await api.delete(`/conversations/${conversationId}`);
}

/** DELETE /api/conversations/:id/messages?from=:fromMessageId — truncate messages. */
export async function truncateConversationMessages(
  conversationId: string,
  fromMessageId: string,
): Promise<void> {
  await api.delete(`/conversations/${conversationId}/messages?from=${fromMessageId}`);
}
