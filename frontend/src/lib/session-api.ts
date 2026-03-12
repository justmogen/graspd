/**
 * HTTP wrappers for /api/sessions endpoints.
 *
 * Called by:
 *   - tutoring-store.selectTopic   (POST /api/sessions/start — findOrCreate)
 *   - TutoringPage on unmount      (PATCH /api/sessions/:id → ended)
 *   - useSessionHistory hook       (GET /api/sessions/:id/messages)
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
  /** true when the session was just created; false when an existing one was found. */
  created?: boolean;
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

/** POST /api/sessions/start — find existing open session or create a new one. */
export interface StartSessionPayload {
  mode: 'deep_dive' | 'quickfire';
  subject: string;
  subStrandId?: string;
  subStrandLabel?: string;
}

// ─── API calls ────────────────────────────────────────────────────────────────

/**
 * Find-or-create a session scoped to a specific sub-strand.
 * Returns an existing open session if one exists, otherwise creates a new one.
 */
export async function startSession(payload: StartSessionPayload): Promise<Session> {
  const { data } = await api.post<Session>('/sessions/start', payload);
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

/** GET /api/sessions — list the authenticated user's sessions, newest first. */
export async function listSessions(params?: {
  limit?: number;
  cursor?: string;
}): Promise<Session[]> {
  const { data } = await api.get<Session[]>('/sessions', { params });
  return data;
}
