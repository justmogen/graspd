/**
 * Main chat area: scrollable message thread + bottom input.
 *
 * Behaviors:
 * - New-conversation entrance page when no messages exist
 * - Sticky context breadcrumb during chat
 * - Streaming-aware thread updates
 */

import { useEffect, useRef, useState, useMemo } from 'react';
import { ChevronRight } from 'lucide-react';
import { motion } from 'framer-motion';

import { cn } from '@/lib/cn';
import type { ChatMessage as ChatMessageType, RagTaxonomySubject } from '../types';

import { ChatMessage } from './chat-message';
import { ChatInput } from './chat-input';
import { ConversationEntrancePanel } from './conversation-entrance-panel';

interface ChatPanelProps {
  messages: ChatMessageType[];
  isStreaming: boolean;
  isLoadingConversation: boolean;
  voiceMode?: boolean;
  onVoiceModeToggle?: () => void;
  onSend: (message: string) => void;
  onEdit?: (messageId: string, text: string) => void;
  onStop?: () => void;
  subjectLabel: string;
  contextEnabled?: boolean;
  canStartChat: boolean;
  studentName: string | null;
  subjects: RagTaxonomySubject[];
  subjectId: string;
  activeTopicId: string | null;
  activeTopicLabel: string | null;
  activeSubStrandId: string | null;
  onSelectSubject: (subjectId: string) => void;
  onSelectTopic: (
    subStrandId: string,
    subStrandLabel: string,
    topicId: string | null,
    topicLabel: string | null,
  ) => void;
  onToggleContext: () => void;
}

export function ChatPanel({
  messages,
  isStreaming,
  isLoadingConversation,
  voiceMode = false,
  onVoiceModeToggle,
  onSend,
  onEdit,
  onStop,
  subjectLabel,
  contextEnabled = true,
  canStartChat,
  studentName,
  subjects,
  subjectId,
  activeTopicId,
  activeTopicLabel,
  activeSubStrandId,
  onSelectSubject,
  onSelectTopic,
  onToggleContext,
}: ChatPanelProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [inputDockHeight, setInputDockHeight] = useState(168);
  const isEmpty = messages.length === 0;

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
  }, [messages, isStreaming]);

  const contextScopeDisplay = useMemo(() => {
    if (!contextEnabled) return <span className="truncate">All Subjects</span>;
    if (!activeTopicId) {
      return (
        <span className="flex items-center gap-1.5 overflow-hidden">
          <span className="truncate">{subjectLabel}</span>
          <ChevronRight className="w-3 h-3 shrink-0 opacity-50 stroke-[3px]" />
          <span className="truncate">All Topics</span>
        </span>
      );
    }
    return (
      <span className="flex items-center gap-1.5 overflow-hidden">
        <span className="truncate">{subjectLabel}</span>
        <ChevronRight className="w-3 h-3 shrink-0 opacity-50 stroke-[3px]" />
        <span className="truncate">{activeTopicLabel ?? 'Selected Topic'}</span>
      </span>
    );
  }, [contextEnabled, subjectLabel, activeTopicId, activeTopicLabel]);

  const contextScopeText = useMemo(() => {
    if (!contextEnabled) return 'All Subjects';
    if (!activeTopicId) return `${subjectLabel} / All Topics`;
    return `${subjectLabel} / ${activeTopicLabel ?? 'Selected Topic'}`;
  }, [contextEnabled, subjectLabel, activeTopicId, activeTopicLabel]);

  const showLoadingSkeleton = isLoadingConversation && isEmpty;
  const showStudioEntrance = isEmpty && !isLoadingConversation;
  const skeletonWidthClasses = ['w-full', 'w-[70%]', 'w-[90%]', 'w-1/2'] as const;

  return (
    <section className="relative flex flex-1 flex-col overflow-hidden bg-background">
      <div className="pointer-events-none absolute inset-0 z-0">
        <div className="absolute top-16 right-[-5rem] h-72 w-72 rounded-full bg-primary/24 blur-3xl opacity-60" />
        <div className="absolute bottom-16 left-[-5rem] h-64 w-64 rounded-full bg-cyan-200/20 blur-3xl opacity-55" />
      </div>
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
            !showStudioEntrance && 'overflow-y-auto overscroll-y-contain',
          )}
          style={
            !showStudioEntrance
              ? {
                  paddingBottom: `${Math.max(inputDockHeight + 20, 180)}px`,
                  WebkitOverflowScrolling: 'touch',
                }
              : undefined
          }
        >
          {showStudioEntrance ? (
            <ConversationEntrancePanel
              studentName={studentName}
              contextEnabled={contextEnabled}
              subjectId={subjectId}
              activeTopicId={activeTopicId}
              activeSubStrandId={activeSubStrandId}
              inputDockHeight={inputDockHeight}
              subjects={subjects}
              onToggleContext={onToggleContext}
              onSelectSubject={onSelectSubject}
              onSelectTopic={onSelectTopic}
              onSend={onSend}
            />
          ) : (
            <div className="tutoring-thread mx-auto flex w-full max-w-4xl flex-col gap-5 px-5 pb-5 pt-5 sm:gap-6 sm:px-8">
              {messages.map((msg, idx) => {
                const isLastAI =
                  msg.role === 'assistant' &&
                  messages.slice(idx + 1).every((m) => m.role !== 'assistant');
                const isStreamingMessage = isStreaming && idx === messages.length - 1;

                return (
                  <motion.div
                    key={msg.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1], delay: Math.min(idx * 0.018, 0.11) + (idx < 3 ? 0.075 : 0) }}
                  >
                    <ChatMessage
                      message={msg}
                      onSend={onSend}
                      onEdit={onEdit}
                      isLastMessage={isLastAI}
                      isStreaming={isStreamingMessage}
                    />
                  </motion.div>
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
        contextScopeDisplay={contextScopeDisplay}
        contextScopeText={contextScopeText}
        onHeightChange={setInputDockHeight}
      />
    </section>
  );
}
