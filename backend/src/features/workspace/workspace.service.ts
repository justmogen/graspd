/**
 * workspace.service.ts — Service layer for workspace operations
 */

import { generateText } from 'ai';
import { pool } from '../../db/client.ts';
import { chatModel } from '../rag/models.ts';
import type { CreateWorkspaceInput, UpdateWorkspaceInput } from './workspace.schema.ts';

// ── Types ─────────────────────────────────────────────────────────────────────

export interface WorkspaceRow {
  id: string;
  student_id: string;
  name: string;
  description?: string;
  created_at: string;
  updated_at: string;
}

export interface WorkspaceDetail extends WorkspaceRow {
  source_count: number;
  note_count: number;
  chat_count: number;
}

export interface SourceRow {
  id: string;
  workspace_id: string;
  source_name: string;
  source_type: string;
  source_url: string | null;
  created_at: string;
}

export interface ChatMessageRow {
  id: string;
  workspace_id: string;
  role: string;
  content: string;
  source_references: string | null;
  created_at: string;
}

interface WorkspaceCountsRow {
  source_count: number;
  note_count: number;
  chat_count: number;
}

const TABLE_NAME = 'student_workspaces';

// ── Text extraction ───────────────────────────────────────────────────────────

const TEXT_EXTENSIONS = new Set([
  'ts',
  'tsx',
  'js',
  'jsx',
  'py',
  'java',
  'cpp',
  'c',
  'h',
  'cs',
  'rb',
  'go',
  'rs',
  'md',
  'csv',
  'xml',
  'yaml',
  'yml',
  'sh',
  'bash',
  'sql',
]);

function extractTextContent(buffer: Buffer, mimeType: string, fileName: string): string | null {
  const ext = fileName.split('.').pop()?.toLowerCase() ?? '';
  const isText =
    mimeType.startsWith('text/') || mimeType === 'application/json' || TEXT_EXTENSIONS.has(ext);
  if (!isText) return null;
  // Limit to first 100 KB to keep DB entries reasonable
  return buffer.slice(0, 100_000).toString('utf-8');
}

// ── Workspace CRUD ────────────────────────────────────────────────────────────

export async function createWorkspace(
  studentId: string,
  data: CreateWorkspaceInput,
): Promise<WorkspaceDetail> {
  const client = await pool.connect();
  try {
    const result = await client.query(
      `INSERT INTO ${TABLE_NAME} (student_id, name, description, created_at, updated_at)
       VALUES ($1, $2, $3, NOW(), NOW())
       RETURNING id, student_id, name, description, created_at, updated_at`,
      [studentId, data.name, data.description || null],
    );
    return { ...(result.rows[0] as WorkspaceRow), source_count: 0, note_count: 0, chat_count: 0 };
  } finally {
    client.release();
  }
}

export async function getWorkspace(
  studentId: string,
  workspaceId: string,
): Promise<WorkspaceDetail | null> {
  const client = await pool.connect();
  try {
    const result = await client.query(
      `SELECT
        w.id, w.student_id, w.name, w.description, w.created_at, w.updated_at,
        COALESCE(COUNT(DISTINCT s.id), 0)::int AS source_count,
        0::int AS note_count,
        COALESCE(COUNT(DISTINCT m.id), 0)::int AS chat_count
       FROM ${TABLE_NAME} w
       LEFT JOIN workspace_sources s ON w.id = s.workspace_id
       LEFT JOIN workspace_chat_messages m ON w.id = m.workspace_id
       WHERE w.id = $1 AND w.student_id = $2
       GROUP BY w.id`,
      [workspaceId, studentId],
    );
    if (result.rows.length === 0) return null;
    return result.rows[0] as WorkspaceDetail;
  } finally {
    client.release();
  }
}

export async function listWorkspaces(studentId: string): Promise<WorkspaceDetail[]> {
  const client = await pool.connect();
  try {
    const result = await client.query(
      `SELECT
        w.id, w.student_id, w.name, w.description, w.created_at, w.updated_at,
        COALESCE(COUNT(DISTINCT s.id), 0)::int AS source_count,
        0::int AS note_count,
        COALESCE(COUNT(DISTINCT m.id), 0)::int AS chat_count
       FROM ${TABLE_NAME} w
       LEFT JOIN workspace_sources s ON w.id = s.workspace_id
       LEFT JOIN workspace_chat_messages m ON w.id = m.workspace_id
       WHERE w.student_id = $1
       GROUP BY w.id
       ORDER BY w.created_at DESC`,
      [studentId],
    );
    return result.rows as WorkspaceDetail[];
  } finally {
    client.release();
  }
}

export async function updateWorkspace(
  studentId: string,
  workspaceId: string,
  data: UpdateWorkspaceInput,
): Promise<WorkspaceDetail | null> {
  const client = await pool.connect();
  try {
    const updates: string[] = ['updated_at = NOW()'];
    const values: unknown[] = [workspaceId, studentId];

    if (data.name !== undefined) {
      updates.push(`name = $${values.length + 1}`);
      values.push(data.name);
    }
    if (data.description !== undefined) {
      updates.push(`description = $${values.length + 1}`);
      values.push(data.description || null);
    }

    const result = await client.query(
      `UPDATE ${TABLE_NAME}
       SET ${updates.join(', ')}
       WHERE id = $1 AND student_id = $2
       RETURNING id, student_id, name, description, created_at, updated_at`,
      values,
    );
    if (result.rows.length === 0) return null;

    const workspace = result.rows[0] as WorkspaceRow;
    const countsResult = await client.query<WorkspaceCountsRow>(
      `SELECT
        COALESCE(COUNT(DISTINCT s.id), 0)::int AS source_count,
        0::int AS note_count,
        COALESCE(COUNT(DISTINCT m.id), 0)::int AS chat_count
       FROM ${TABLE_NAME} w
       LEFT JOIN workspace_sources s ON w.id = s.workspace_id
       LEFT JOIN workspace_chat_messages m ON w.id = m.workspace_id
       WHERE w.id = $1`,
      [workspaceId],
    );
    const counts = countsResult.rows[0] ?? { source_count: 0, note_count: 0, chat_count: 0 };
    return { ...workspace, ...counts };
  } finally {
    client.release();
  }
}

export async function deleteWorkspace(studentId: string, workspaceId: string): Promise<boolean> {
  const client = await pool.connect();
  try {
    const result = await client.query(
      `DELETE FROM ${TABLE_NAME} WHERE id = $1 AND student_id = $2`,
      [workspaceId, studentId],
    );
    return (result.rowCount ?? 0) > 0;
  } finally {
    client.release();
  }
}

// ── Sources ───────────────────────────────────────────────────────────────────

export async function addWorkspaceSource(
  studentId: string,
  workspaceId: string,
  file: { buffer: Buffer; originalname: string; mimetype: string },
): Promise<SourceRow> {
  const client = await pool.connect();
  try {
    // Verify ownership
    const ws = await client.query(
      `SELECT id FROM ${TABLE_NAME} WHERE id = $1 AND student_id = $2`,
      [workspaceId, studentId],
    );
    if (ws.rows.length === 0) throw new Error('Workspace not found');

    const ext = file.originalname.split('.').pop()?.toLowerCase() ?? '';
    let sourceType = 'other';
    if (ext === 'pdf') sourceType = 'pdf';
    else if (['txt', 'md', 'doc', 'docx'].includes(ext)) sourceType = 'article';
    else if (['js', 'ts', 'tsx', 'jsx', 'py', 'java', 'cpp', 'json', 'html', 'css'].includes(ext))
      sourceType = 'code';

    // Extract text content for AI context (text-based files only)
    const contentText = extractTextContent(file.buffer, file.mimetype, file.originalname);

    const result = await client.query(
      `INSERT INTO workspace_sources (workspace_id, source_name, source_type, content_text, created_at)
       VALUES ($1, $2, $3, $4, NOW())
       RETURNING id, workspace_id, source_name, source_type, source_url, created_at`,
      [workspaceId, file.originalname, sourceType, contentText],
    );

    return result.rows[0] as SourceRow;
  } finally {
    client.release();
  }
}

export async function listWorkspaceSources(
  studentId: string,
  workspaceId: string,
): Promise<SourceRow[]> {
  const client = await pool.connect();
  try {
    const ws = await client.query(
      `SELECT id FROM ${TABLE_NAME} WHERE id = $1 AND student_id = $2`,
      [workspaceId, studentId],
    );
    if (ws.rows.length === 0) throw new Error('Workspace not found');

    const result = await client.query(
      `SELECT id, workspace_id, source_name, source_type, source_url, created_at
       FROM workspace_sources
       WHERE workspace_id = $1
       ORDER BY created_at ASC`,
      [workspaceId],
    );
    return result.rows as SourceRow[];
  } finally {
    client.release();
  }
}

export async function removeWorkspaceSource(
  studentId: string,
  workspaceId: string,
  sourceId: string,
): Promise<boolean> {
  const client = await pool.connect();
  try {
    const result = await client.query(
      `DELETE FROM workspace_sources
       WHERE id = $1
         AND workspace_id = $2
         AND workspace_id IN (SELECT id FROM ${TABLE_NAME} WHERE student_id = $3)`,
      [sourceId, workspaceId, studentId],
    );
    return (result.rowCount ?? 0) > 0;
  } finally {
    client.release();
  }
}

// ── Chat messages ─────────────────────────────────────────────────────────────

export async function listChatMessages(
  studentId: string,
  workspaceId: string,
  limit = 200,
): Promise<ChatMessageRow[]> {
  const client = await pool.connect();
  try {
    const ws = await client.query(
      `SELECT id FROM ${TABLE_NAME} WHERE id = $1 AND student_id = $2`,
      [workspaceId, studentId],
    );
    if (ws.rows.length === 0) throw new Error('Workspace not found');

    const result = await client.query(
      `SELECT id, workspace_id, role, content, source_references, created_at
       FROM workspace_chat_messages
       WHERE workspace_id = $1
       ORDER BY created_at ASC
       LIMIT $2`,
      [workspaceId, limit],
    );
    return result.rows as ChatMessageRow[];
  } finally {
    client.release();
  }
}

// ── Chat ──────────────────────────────────────────────────────────────────────

export async function processWorkspaceChat(
  studentId: string,
  workspaceId: string,
  message: string,
  sourceIds: string[] = [],
): Promise<{
  id: string;
  role: 'assistant';
  content: string;
  sourceReferences: string[];
  timestamp: string;
}> {
  const client = await pool.connect();
  try {
    // Verify ownership
    const ws = await client.query(
      `SELECT id FROM ${TABLE_NAME} WHERE id = $1 AND student_id = $2`,
      [workspaceId, studentId],
    );
    if (ws.rows.length === 0) throw new Error('Workspace not found');

    // Persist user message
    await client.query(
      `INSERT INTO workspace_chat_messages (workspace_id, role, content, created_at)
       VALUES ($1, 'user', $2, NOW())`,
      [workspaceId, message],
    );

    // Fetch source names + content for selected sources
    let sourceReferences: string[] = [];
    let sourcesContext = '';
    if (sourceIds.length > 0) {
      const sourcesResult = await client.query(
        `SELECT source_name, content_text FROM workspace_sources
         WHERE id = ANY($1) AND workspace_id = $2`,
        [sourceIds, workspaceId],
      );
      sourceReferences = sourcesResult.rows.map((r: { source_name: string }) => r.source_name);
      const textSources = sourcesResult.rows.filter(
        (r: { content_text: string | null }) => r.content_text,
      );
      if (textSources.length > 0) {
        sourcesContext = textSources
          .map(
            (r: { source_name: string; content_text: string }) =>
              `--- SOURCE: ${r.source_name} ---\n${r.content_text.slice(0, 30_000)}\n---`,
          )
          .join('\n\n');
      }
    }

    // Fetch recent chat history (last 20 messages for context)
    const historyResult = await client.query(
      `SELECT role, content FROM workspace_chat_messages
       WHERE workspace_id = $1
       ORDER BY created_at DESC
       LIMIT 20`,
      [workspaceId],
    );
    const history = (historyResult.rows as { role: string; content: string }[]).reverse();
    // Drop the user message we just inserted (last item) — it's passed separately as the new message
    const priorHistory = history.slice(0, -1);

    // Build AI prompt
    const systemPrompt = buildSystemPrompt(sourcesContext);
    const messagesForAI = [
      ...priorHistory.map((m) => ({ role: m.role as 'user' | 'assistant', content: m.content })),
      { role: 'user' as const, content: message },
    ];

    const { text } = await generateText({
      model: chatModel,
      system: systemPrompt,
      messages: messagesForAI,
    });

    // Persist assistant response
    const insertResult = await client.query(
      `INSERT INTO workspace_chat_messages (workspace_id, role, content, source_references, created_at)
       VALUES ($1, 'assistant', $2, $3, NOW())
       RETURNING id, created_at`,
      [workspaceId, text, sourceReferences.length > 0 ? JSON.stringify(sourceReferences) : null],
    );

    const saved = insertResult.rows[0] as { id: string; created_at: string };

    return {
      id: saved.id,
      role: 'assistant',
      content: text,
      sourceReferences,
      timestamp: saved.created_at,
    };
  } finally {
    client.release();
  }
}

function buildSystemPrompt(sourcesContext: string): string {
  const base = `You are an intelligent AI study assistant integrated into a student's personal workspace.
Your role is to help the student understand, explore, and learn from their uploaded sources.
Be concise, educational, and engaging. Respond in plain text without markdown headers.
When summarizing, structure your answer with clear paragraphs covering key topics and main points, then list follow-up questions at the end.`;

  if (!sourcesContext) return base;

  return `${base}

The student has uploaded the following source material. Base your responses on this content:

${sourcesContext}`;
}
