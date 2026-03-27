import { useState, useEffect, useCallback } from 'react';
import { AlertTriangle, X } from 'lucide-react';
import { useDeleteConversation } from '../hooks/use-conversations';
import { useTutoringStore } from '../store/tutoring-store';
import { useNavigate } from '@tanstack/react-router';
import { type Conversation } from '@/lib/conversation-api';
import { cn } from '@/lib/cn';

interface DeleteConversationModalProps {
  conversation: Conversation | null;
  currentConversationId?: string | null;
  routeTo?: '/tutoring';
  onClose: () => void;
}

export function DeleteConversationModal({
  conversation,
  currentConversationId,
  routeTo = '/tutoring',
  onClose,
}: DeleteConversationModalProps) {
  const { mutate: deleteConversation, isPending } = useDeleteConversation();
  const navigate = useNavigate();
  const selectSubject = useTutoringStore((s) => s.selectSubject);
  const setConversationId = useTutoringStore((s) => s.setConversationId);
  const [isVisible, setIsVisible] = useState(false);

  // Animate in
  useEffect(() => {
    if (conversation) {
      requestAnimationFrame(() => setIsVisible(true));
    } else {
      requestAnimationFrame(() => setIsVisible(false));
    }
  }, [conversation]);

  const handleClose = useCallback(() => {
    setIsVisible(false);
    setTimeout(onClose, 200); // Wait for exit animation
  }, [onClose]);

  const handleDelete = useCallback(() => {
    if (!conversation) return;
    deleteConversation(conversation.id, {
      onSuccess: () => {
        if (currentConversationId === conversation.id) {
          // Reset currently open deleted conversation to a clean subject-level state.
          setConversationId(null);
          selectSubject(conversation.subjectId);
          void navigate({ to: routeTo, search: { subject: conversation.subjectId } });
        }
        handleClose();
      },
    });
  }, [
    conversation,
    deleteConversation,
    currentConversationId,
    setConversationId,
    selectSubject,
    navigate,
    routeTo,
    handleClose,
  ]);

  // Close on Escape
  useEffect(() => {
    if (!conversation) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handleClose();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [conversation, handleClose]);

  if (!conversation) return null;

  const title = conversation.title || 'General Discussion';

  return (
    <div
      className={cn(
        'fixed inset-0 z-50 flex items-center justify-center p-4 transition-all duration-200',
        isVisible ? 'bg-black/40 backdrop-blur-sm' : 'bg-transparent pointer-events-none',
      )}
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
      onKeyDown={(e) => {
        if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) {
          handleClose();
        }
      }}
      role="button"
      tabIndex={isVisible ? 0 : -1}
      aria-label="Close modal"
    >
      <div
        className={cn(
          'relative w-full max-w-95 rounded-3xl border border-border/60',
          'bg-surface/85 backdrop-blur-2xl shadow-2xl',
          'transition-all duration-300 ease-out',
          isVisible ? 'opacity-100 translate-y-0 scale-100' : 'opacity-0 translate-y-6 scale-95',
        )}
        role="dialog"
        aria-modal="true"
      >
        {/* Close button */}
        <button
          type="button"
          onClick={handleClose}
          className="absolute right-4 top-4 rounded-full p-1.5 text-muted hover:bg-surface hover:text-foreground transition-colors"
        >
          <X className="w-4 h-4" strokeWidth={2.5} />
        </button>

        {/* Content */}
        <div className="flex flex-col items-center gap-4 px-8 pt-8 pb-6 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-error/10 ring-1 ring-error/20">
            <AlertTriangle className="w-6 h-6 text-error" strokeWidth={2} />
          </div>

          <div>
            <h3 className="text-[15px] font-bold text-foreground">Delete conversation?</h3>
            <p className="mt-2 text-[13px] leading-relaxed text-muted max-w-70">
              <span className="font-semibold text-foreground">&ldquo;{title}&rdquo;</span> will be
              permanently removed from your history.
            </p>
          </div>
        </div>

        {/* Actions */}
        <div className="flex gap-3 border-t border-border/40 px-6 py-4">
          <button
            type="button"
            onClick={handleClose}
            disabled={isPending}
            className={cn(
              'flex-1 rounded-2xl border border-border/80 py-2.5 text-[13px] font-semibold text-foreground',
              'hover:bg-surface transition-colors',
              'disabled:opacity-50',
            )}
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleDelete}
            disabled={isPending}
            className={cn(
              'flex-1 rounded-2xl py-2.5 text-[13px] font-semibold text-white',
              'bg-error hover:bg-error/90 transition-colors shadow-sm',
              'disabled:opacity-50',
              isPending && 'animate-pulse',
            )}
          >
            {isPending ? 'Deleting...' : 'Delete'}
          </button>
        </div>
      </div>
    </div>
  );
}

export { DeleteConversationModal as DeleteSessionModal };
