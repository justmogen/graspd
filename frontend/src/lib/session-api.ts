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
  subjectId: string;
  topicId: string;
  subtopicId: string | null;
  title: string | null;
  endedAt: string | null;
  createdAt: string;
  updatedAt: string;

  // Legacy aliases kept for backwards compatibility across features.
  subject: string;
  activeSubStrandId: string | null;
  activeSubStrandLabel: string | null;
}

type RawSession = Omit<Session, 'subject' | 'activeSubStrandId' | 'activeSubStrandLabel'>;

function normalizeSession(session: RawSession): Session {
  const legacy = session as Partial<Pick<Session, 'subject' | 'activeSubStrandId' | 'activeSubStrandLabel'>>;
  return {
    ...session,
    subject: legacy.subject ?? session.subjectId,
    activeSubStrandId: legacy.activeSubStrandId ?? session.subtopicId,
    activeSubStrandLabel: legacy.activeSubStrandLabel ?? null,
  };
}

// ─── API calls ────────────────────────────────────────────────────────────────

/** Create a new session. */
export async function createSession(payload: {
  mode: 'deep_dive' | 'quickfire';
  subjectId: string;
  topicId: string;
}): Promise<Session> {
  const { data } = await api.post<RawSession>('/sessions', payload);
  return normalizeSession(data);
}

/** GET /api/sessions — list the authenticated user's sessions, newest first. */
export async function listSessions(params?: {
  limit?: number;
  cursor?: string;
}): Promise<Session[]> {
  const { data } = await api.get<RawSession[]>('/sessions', { params });
  return (data ?? []).map(normalizeSession);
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
