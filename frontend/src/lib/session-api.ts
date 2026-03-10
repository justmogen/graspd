/**
 * HTTP wrappers for /api/sessions endpoints.
 *
 * Called by:
 *   - useSessionConfigStore.initializeSession  (POST /api/sessions)
 *   - Tutoring page on unmount                 (PATCH /api/sessions/:id → ended)
 *   - useSessionHistory hook                   (GET /api/sessions/:id/messages)
 */

import api from './api-client';

// ─── Types ────────────────────────────────────────────────────────────────────

export interface Session {
  id: string;
  userId: string;
  mode: 'deep_dive' | 'quickfire';
  grade: number;
  subject: string;
  title: string | null;
  activeSubStrandId: string | null;
  activeSubStrandLabel: string | null;
  endedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ConversationMessage {
  id: string;
  sessionId: string;
  role: 'user' | 'assistant';
  content: string;
  metadata: string | null; // JSON string — parse if you need intent/chunks/latency
  createdAt: string;
}

// ─── Requests ─────────────────────────────────────────────────────────────────

export interface CreateSessionPayload {
  mode: 'deep_dive' | 'quickfire';
  subject: string;
  title?: string; // optional override; defaults to "subject – mode" on backend
  // grade is NOT sent — backend fetches it from the student profile
}

// ─── API calls ────────────────────────────────────────────────────────────────

export async function createSession(payload: CreateSessionPayload): Promise<Session> {
  const { data } = await api.post<Session>('/sessions', payload);
  return data;
}

export async function getSession(sessionId: string): Promise<Session> {
  const { data } = await api.get<Session>(`/sessions/${sessionId}`);
  return data;
}

export async function getSessionMessages(sessionId: string): Promise<ConversationMessage[]> {
  const { data } = await api.get<ConversationMessage[]>(`/sessions/${sessionId}/messages`);
  return data;
}

export async function endSession(sessionId: string): Promise<Session> {
  const { data } = await api.patch<Session>(`/sessions/${sessionId}`, { ended: true });
  return data;
}

export async function updateSessionTitle(sessionId: string, title: string): Promise<Session> {
  const { data } = await api.patch<Session>(`/sessions/${sessionId}`, { title });
  return data;
}

export async function updateSessionTopic(
  sessionId: string,
  activeSubStrandId: string,
  activeSubStrandLabel: string,
): Promise<Session> {
  const { data } = await api.patch<Session>(`/sessions/${sessionId}`, {
    activeSubStrandId,
    activeSubStrandLabel,
  });
  return data;
}
