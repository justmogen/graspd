/**
 * Main chat area: scrollable message thread + bottom input.
 *
 * Behaviors:
 * - New-session entrance page when no messages exist
 * - Sticky context breadcrumb during chat
 * - Streaming-aware thread updates
 */

import { useEffect, useRef } from 'react';

import { cn } from '@/lib/cn';
import type { ChatMessage as ChatMessageType, RagTaxonomySubject } from '../types';

import { ChatMessage } from './chat-message';
import { ChatInput } from './chat-input';
import { StrandContextBanner } from './strand-context-banner';
import { SessionEntrancePanel } from './session-entrance-panel';

interface ChatPanelProps {
  messages: ChatMessageType[];
  isStreaming: boolean;
  isLoadingSession: boolean;
  voiceMode?: boolean;
  onVoiceModeToggle?: () => void;
  onSend: (message: string) => void;
  onEdit?: (messageId: string, text: string) => void;
  onStop?: () => void;
  subjectLabel: string;
  strandLabel: string | null;
  subStrandLabel: string | null;
  contextEnabled?: boolean;
  canStartChat: boolean;
  studentName: string | null;
  subjects: RagTaxonomySubject[];
  subjectId: string;
  activeTopicId: string | null;
  activeSubStrandId: string | null;
  onSelectSubject: (subjectId: string) => void;
  onSelectTopic: (
    subStrandId: string,
    subStrandLabel: string,
    topicId: string,
    topicLabel: string,
  ) => void;
  onToggleContext: () => void;
}

export function ChatPanel({
  messages,
  isStreaming,
  isLoadingSession,
  voiceMode = false,
  onVoiceModeToggle,
  onSend,
  onEdit,
  onStop,
  subjectLabel,
  strandLabel,
  subStrandLabel,
  contextEnabled = true,
  canStartChat,
  studentName,
  subjects,
  subjectId,
  activeTopicId,
  activeSubStrandId,
  onSelectSubject,
  onSelectTopic,
  onToggleContext,
}: ChatPanelProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const isEmpty = messages.length === 0;

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
  }, [messages, isStreaming]);

  const showLoadingSkeleton = isLoadingSession && isEmpty;
  const showStudioEntrance = isEmpty && !isLoadingSession;
  const skeletonWidthClasses = ['w-full', 'w-[70%]', 'w-[90%]', 'w-1/2'] as const;

  return (
    <section className="relative flex flex-1 flex-col overflow-hidden bg-background">
      {showLoadingSkeleton ? (
        <div className="flex flex-1 animate-pulse flex-col gap-4 p-6">
          {skeletonWidthClasses.map((widthClass, i) => (
            <div
              key={i}
              className={cn(
                'h-4 rounded-full bg-raised',
                widthClass,
                i % 2 === 0 ? 'max-w-2xl' : 'max-w-lg self-end',
              )}
            />
          ))}
        </div>
      ) : (
        <div
          ref={scrollRef}
          className={cn(
            'relative flex flex-1 flex-col',
            !showStudioEntrance && 'overflow-y-auto pb-52',
          )}
        >
          {!showStudioEntrance && (
            <StrandContextBanner
              subjectLabel={subjectLabel}
              strandLabel={strandLabel}
              subStrandLabel={subStrandLabel}
            />
          )}

          {showStudioEntrance ? (
            <SessionEntrancePanel
              studentName={studentName}
              contextEnabled={contextEnabled}
              subjectId={subjectId}
              activeTopicId={activeTopicId}
              activeSubStrandId={activeSubStrandId}
              subjects={subjects}
              onToggleContext={onToggleContext}
              onSelectSubject={onSelectSubject}
              onSelectTopic={onSelectTopic}
              onSend={onSend}
            />
          ) : (
            <div className="flex flex-col gap-6 px-5 pb-5 pt-5 sm:px-8 max-w-4xl mx-auto w-full">
              {messages.map((msg, idx) => {
                const isLastAI =
                  msg.role === 'assistant' &&
                  messages.slice(idx + 1).every((m) => m.role !== 'assistant');
                const isStreamingMessage = isStreaming && idx === messages.length - 1;

                return (
                  <ChatMessage
                    key={msg.id}
                    message={msg}
                    onSend={onSend}
                    onEdit={onEdit}
                    isLastMessage={isLastAI}
                    isStreaming={isStreamingMessage}
                  />
                );
              })}
            </div>
          )}
        </div>
      )}

      <ChatInput
        onSend={onSend}
        isLoading={isStreaming}
        isDisabled={!canStartChat}
        voiceMode={voiceMode}
        onVoiceModeToggle={onVoiceModeToggle}
        onStop={onStop}
        contextEnabled={contextEnabled}
      />
    </section>
  );
}
