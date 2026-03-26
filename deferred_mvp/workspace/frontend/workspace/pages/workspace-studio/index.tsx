import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from '@tanstack/react-router';
import { useWorkspace } from '../../hooks/use-workspaces';
import { capitalizeFirst } from '../../utils';
import api, { ApiError } from '@/lib/api-client';
import {
  listWorkspaceSources,
  uploadWorkspaceSource,
  deleteWorkspaceSource,
  listWorkspaceChatMessages,
} from '@/lib/workspace-api';
import type { WorkspaceSource, ChatMessage } from './types';
import { SourcesSidebar } from './sources-sidebar';
import { StudioChat } from './studio-chat';
import { StudioPanel } from './creative-canvas';

function generateId(): string {
  return Math.random().toString(36).substring(2, 11);
}

export function WorkspaceStudioPage() {
  const { workspaceId } = useParams({ from: '/workspace/$workspaceId/studio' });
  const navigate = useNavigate();
  const { data: workspace, isLoading } = useWorkspace(workspaceId);

  const [sources, setSources] = useState<WorkspaceSource[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isChatLoading, setIsChatLoading] = useState(false);
  const [isSourcesLoading, setIsSourcesLoading] = useState(false);
  const [sourcesOpen, setSourcesOpen] = useState(true);
  const [studioOpen, setStudioOpen] = useState(true);
  const [mobileTab, setMobileTab] = useState<'sources' | 'chat' | 'studio'>('chat');

  const selectedSourceCount = sources.filter((s) => s.isSelected).length;

  // ── Load persisted data on mount ──────────────────────────────────────────

  // Tracks previous sources.length to detect user-added sources vs. initial API load
  const prevSourcesLenRef = useRef(0);

  useEffect(() => {
    let cancelled = false;
    Promise.all([listWorkspaceSources(workspaceId), listWorkspaceChatMessages(workspaceId)])
      .then(([apiSources, apiMessages]) => {
        if (cancelled) return;
        // Pre-set the ref so the auto-summary effect doesn't misfire on load
        prevSourcesLenRef.current = apiSources.length;
        setSources(
          apiSources.map((s) => ({
            id: s.id,
            workspaceId: s.workspaceId,
            name: s.name,
            type: s.type,
            fileUrl: '',
            addedAt: s.addedAt,
            isSelected: true,
          })),
        );
        setMessages(
          apiMessages.map((m) => ({
            id: m.id,
            role: m.role,
            content: m.content,
            timestamp: m.timestamp,
            sourceReferences: m.sourceReferences,
          })),
        );
      })
      .catch((err: unknown) => {
        console.error('[studio] Failed to load workspace data:', err);
      });
    return () => {
      cancelled = true;
    };
  }, [workspaceId]);

  // ── Auto-summarize when the first source is added (NotebookLM-style) ──────

  useEffect(() => {
    const prev = prevSourcesLenRef.current;
    prevSourcesLenRef.current = sources.length;
    // Only fire when user adds the very first source with no chat history
    if (prev === 0 && sources.length > 0 && messages.length === 0) {
      const names = sources.map((s) => s.name).join(', ');
      handleSendMessage(
        `I've just added the following source(s): ${names}. Please provide a detailed summary of the content, highlighting the key topics, main arguments, and important details. Afterwards, suggest 3–5 insightful follow-up questions I could explore.`,
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sources.length]);

  // ── Sources ───────────────────────────────────────────────────────────────

  const handleAddSource = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.multiple = true;
    input.accept =
      '.pdf,.txt,.md,.doc,.docx,.csv,.json,.js,.ts,.tsx,.jsx,.py,.java,.cpp,.html,.css';

    input.onchange = (e: Event) => {
      const files = (e.target as HTMLInputElement).files;
      if (!files || files.length === 0) return;

      setIsSourcesLoading(true);
      Promise.all(Array.from(files).map((file) => uploadWorkspaceSource(workspaceId, file)))
        .then((uploaded) => {
          setSources((prev) => [
            ...prev,
            ...uploaded.map((s) => ({
              id: s.id,
              workspaceId: s.workspaceId,
              name: s.name,
              type: s.type,
              fileUrl: '',
              addedAt: s.addedAt,
              isSelected: true,
            })),
          ]);
        })
        .catch((err: unknown) => {
          console.error('[studio] Failed to upload source:', err);
        })
        .finally(() => setIsSourcesLoading(false));
    };

    input.click();
  };

  const handleToggleSource = (sourceId: string, isSelected: boolean) => {
    setSources((prev) => prev.map((s) => (s.id === sourceId ? { ...s, isSelected } : s)));
  };

  const handleRemoveSource = (sourceId: string) => {
    // Optimistic removal
    setSources((prev) => prev.filter((s) => s.id !== sourceId));
    deleteWorkspaceSource(workspaceId, sourceId).catch((err: unknown) => {
      console.error('[studio] Failed to delete source:', err);
    });
  };

  // ── Chat ──────────────────────────────────────────────────────────────────

  const handleSendMessage = (message: string) => {
    const userMsg: ChatMessage = {
      id: generateId(),
      role: 'user',
      content: message,
      timestamp: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, userMsg]);
    setIsChatLoading(true);

    const selectedSourceIds = sources.filter((s) => s.isSelected).map((s) => s.id);

    api
      .post<{
        id: string;
        role: 'assistant';
        content: string;
        sourceReferences: string[];
        timestamp: string;
      }>(`/workspaces/${workspaceId}/chat`, { message, sourceIds: selectedSourceIds })
      .then(({ data }) => {
        setMessages((prev) => [
          ...prev,
          {
            id: data.id,
            role: 'assistant',
            content: data.content,
            timestamp: data.timestamp,
            sourceReferences: data.sourceReferences ?? [],
          },
        ]);
      })
      .catch((err: unknown) => {
        const errorText =
          err instanceof ApiError
            ? err.message
            : err instanceof Error
              ? err.message
              : 'Something went wrong. Please try again.';
        setMessages((prev) => [
          ...prev,
          {
            id: generateId(),
            role: 'assistant',
            content: errorText,
            timestamp: new Date().toISOString(),
          },
        ]);
      })
      .finally(() => setIsChatLoading(false));
  };

  // ── Render ────────────────────────────────────────────────────────────────

  if (isLoading) {
    return (
      <div className="h-screen w-full flex items-center justify-center bg-slate-50">
        <div className="space-y-3">
          <div className="h-8 bg-slate-200 rounded-xl w-64 animate-pulse" />
          <div className="h-4 bg-slate-200 rounded-xl w-96 animate-pulse" />
        </div>
      </div>
    );
  }

  if (!workspace) {
    return (
      <div className="h-screen w-full flex flex-col items-center justify-center bg-slate-50">
        <h2 className="text-2xl font-bold text-slate-900 mb-2">Workspace not found</h2>
        <p className="text-slate-400 mb-6">
          The workspace you&apos;re looking for doesn&apos;t exist.
        </p>
        <button
          onClick={() => void navigate({ to: '/workspace' })}
          className="bg-indigo-500 hover:bg-indigo-600 text-white font-semibold py-2 px-6 rounded-xl transition-colors"
        >
          Back to Workspaces
        </button>
      </div>
    );
  }

  return (
    <div className="h-dvh flex flex-col bg-slate-50 overflow-hidden">
      {/* Slim breadcrumb nav */}
      <nav className="flex items-center gap-2 px-5 pt-4 pb-0 shrink-0">
        <button
          onClick={() => void navigate({ to: '/workspace' })}
          className="flex items-center gap-1 text-sm text-slate-500 hover:text-slate-800 transition-colors"
          aria-label="Back to workspaces"
        >
          <span className="material-symbols-outlined text-[16px]">arrow_back</span>
          Workspaces
        </button>
        <span className="text-slate-300 text-sm">›</span>
        <span className="text-sm font-semibold text-slate-800 truncate max-w-50">
          {capitalizeFirst(workspace.name)}
        </span>
      </nav>

      {/* Mobile top tab bar */}
      <nav className="md:hidden bg-white border-b border-slate-100 flex shrink-0 z-30">
        {(
          [
            { id: 'sources', label: 'Sources', icon: 'description' },
            { id: 'chat', label: 'Chat', icon: 'chat' },
            { id: 'studio', label: 'Studio', icon: 'auto_awesome' },
          ] as const
        ).map(({ id, label, icon }) => (
          <button
            key={id}
            onClick={() => setMobileTab(id)}
            className={`flex-1 flex flex-col items-center justify-center py-2.5 gap-0.5 text-xs font-medium transition-colors ${
              mobileTab === id ? 'text-indigo-600 border-b-2 border-indigo-500' : 'text-slate-400'
            }`}
          >
            <span
              className={`material-symbols-outlined text-[20px] ${mobileTab === id ? 'text-indigo-600' : 'text-slate-400'}`}
            >
              {icon}
            </span>
            {label}
          </button>
        ))}
      </nav>

      {/* Three-panel layout */}
      <div className="flex-1 flex flex-col md:flex-row gap-4 p-4 md:pb-4 overflow-hidden min-h-0">
        {/* Sources — full-screen on mobile when active tab, normal on desktop */}
        <div
          className={`${mobileTab === 'sources' ? 'flex flex-col min-h-0 flex-1' : 'hidden'} md:contents`}
        >
          <SourcesSidebar
            sources={sources}
            isOpen={sourcesOpen}
            isLoading={isSourcesLoading}
            onToggle={() => setSourcesOpen((v) => !v)}
            onAddSource={handleAddSource}
            onToggleSource={handleToggleSource}
            onRemoveSource={handleRemoveSource}
          />
        </div>

        {/* Chat — full-screen on mobile when active tab, flex-1 on desktop */}
        <div
          className={`${mobileTab === 'chat' ? 'flex flex-col min-h-0 flex-1' : 'hidden'} md:contents`}
        >
          <StudioChat
            messages={messages}
            isLoading={isChatLoading}
            workspaceName={capitalizeFirst(workspace.name)}
            selectedSourceCount={selectedSourceCount}
            onSendMessage={handleSendMessage}
            onClearMessages={() => setMessages([])}
          />
        </div>

        {/* Studio — full-screen on mobile when active tab, normal on desktop */}
        <div
          className={`${mobileTab === 'studio' ? 'flex flex-col min-h-0 flex-1' : 'hidden'} md:contents`}
        >
          <StudioPanel
            isOpen={studioOpen}
            onToggle={() => setStudioOpen((v) => !v)}
            onAddNote={() =>
              handleSendMessage('Create a concise study note from my selected sources.')
            }
          />
        </div>
      </div>
    </div>
  );
}
