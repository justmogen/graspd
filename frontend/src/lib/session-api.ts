/**
 *
 *   - createSession       (POST   /api/sessions)
 *   - listSessions        (GET    /api/sessions)
 *   - getSessionMessages  (GET    /api/sessions/:id/messages)
 *   - deleteSession       (DELETE /api/sessions/:id)
 */

import api from './api-client';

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

// ─── API calls ────────────────────────────────────────────────────────────────

/** Create a new session. */
export async function createSession(payload: {
  mode: 'deep_dive' | 'quickfire';
  subject: string;
  subStrandId?: string;
  subStrandLabel?: string;
}): Promise<Session> {
  const { data } = await api.post<Session>('/sessions', payload);
  return data;
}

/** GET /api/sessions — list the authenticated user's sessions, newest first. */
export async function listSessions(params?: {
  limit?: number;
  cursor?: string;
}): Promise<Session[]> {
  const { data } = await api.get<Session[]>('/sessions', { params });
  return data ?? [];
}

/** GET /api/sessions/:id/messages — fetch conversation messages for a session. */
export async function getSessionMessages(sessionId: string): Promise<
  {
    id: string;
    sessionId: string;
    role: 'user' | 'assistant';
    content: string;
    metadata: string | null;
    createdAt: string;
  }[]
> {
  const { data } = await api.get<
    {
      id: string;
      sessionId: string;
      role: 'user' | 'assistant';
      content: string;
      metadata: string | null;
      createdAt: string;
    }[]
  >(`/sessions/${sessionId}/messages`);
  return data ?? [];
}

/** DELETE /api/sessions/:id — remove a session and its messages. */
export async function deleteSession(sessionId: string): Promise<void> {
  await api.delete(`/sessions/${sessionId}`);
}

/** DELETE /api/sessions/:id/messages?from=:fromMsgId — truncate messages. */
export async function truncateMessages(sessionId: string, fromMsgId: string): Promise<void> {
  await api.delete(`/sessions/${sessionId}/messages?from=${fromMsgId}`);
}
