export interface WorkspaceSource {
  id: string;
  workspaceId: string;
  name: string;
  type: 'pdf' | 'article' | 'code' | 'other';
  fileUrl: string;
  addedAt: string;
  isSelected: boolean;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  sourceReferences?: string[];
}
