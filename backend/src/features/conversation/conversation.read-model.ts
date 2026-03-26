import type { ParsedAssistantContent } from './parsed-content.ts';

interface ConversationMessageRow {
  id: string;
  conversationId: string;
  role: 'user' | 'assistant';
  content: string;
  metadata: string | null;
  parsedContent: string | null;
  createdAt: Date;
}

interface ConversationRow {
  id: string;
  userId: string;
  mode: 'deep_dive' | 'quickfire';
  grade: number;
  subjectId: string;
  topicId: string;
  title: string | null;
  endedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

interface ConversationListRow extends ConversationRow {
  messageCount: number;
}

function parseParsedAssistantContent(raw: string | null): ParsedAssistantContent | null {
  if (!raw) return null;

  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object') return null;

    const candidate = parsed as Partial<ParsedAssistantContent>;
    if (candidate.version !== 1) return null;
    if (candidate.rendererVersion !== 'rich-chat-v1') return null;
    if (!Array.isArray(candidate.blocks) || !Array.isArray(candidate.contentTypes)) return null;

    return candidate as ParsedAssistantContent;
  } catch {
    return null;
  }
}

export function toConversationMessageResponse(row: ConversationMessageRow) {
  return {
    id: row.id,
    conversationId: row.conversationId,
    role: row.role,
    content: row.content,
    metadata: row.metadata,
    parsedContent: parseParsedAssistantContent(row.parsedContent),
    createdAt: row.createdAt,
  };
}

export function toConversationResponse(row: ConversationRow) {
  return {
    id: row.id,
    mode: row.mode,
    grade: row.grade,
    subjectId: row.subjectId,
    topicId: row.topicId,
    title: row.title,
    endedAt: row.endedAt,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

export function toConversationListItemResponse(row: ConversationListRow) {
  return {
    ...toConversationResponse(row),
    messageCount: row.messageCount,
  };
}
