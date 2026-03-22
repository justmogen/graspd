const fs = require('fs');
const code = `import { useState, useRef, useCallback, useEffect, KeyboardEvent } from 'react';
import { Paperclip, Mic, MicOff, ArrowUp, Square } from 'lucide-react';

import { cn } from '@/lib/cn';

const MAX_TEXTAREA_HEIGHT = 176;

interface ChatInputProps {
  onSend: (message: string) => void;
  isLoading?: boolean;
  isEnded?: boolean;
  isDisabled?: boolean;
  voiceMode?: boolean;
  onVoiceModeToggle?: () => void;
  onStop?: () => void;
  className?: string;
}

export function ChatInput({
  onSend,
  isLoading = false,
  isEnded = false,
  isDisabled = false,
  voiceMode = false,
  onVoiceModeToggle,
  onStop,
  className,
}: ChatInputProps) {
  const [value, setValue] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const resizeTextarea = useCallback(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = \`\${Math.min(el.scrollHeight, MAX_TEXTAREA_HEIGHT)}px\`;
  }, []);

  useEffect(() => {
    if (!value) {
      if (textareaRef.current) {
        textareaRef.current.style.height = 'auto';
      }
    } else {
      resizeTextarea();
    }
  }, [value, resizeTextarea]);

  const handleSubmit = useCallback(() => {
    if (!value.trim() || isLoading || isEnded || isDisabled) return;
    onSend(value.trim());
    setValue('');
    if (textareaRef.current) {
      textareaRef.current.focus();
    }
  }, [value, isLoading, isEnded, isDisabled, onSend]);

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const disabled = isEnded || isDisabled;
  const canSend = value.trim().length > 0 && !isLoading && !disabled;

  return (
    <div className={cn('px-5 sm:px-8 pb-8 pt-2 sticky bottom-0 z-40 bg-gradient-to-t from-background via-background to-transparent', className)}>
      <div className="max-w-4xl mx-auto">
        <div className="bg-surface-container-lowest border border-surface-container shadow-2xl shadow-primary/5 rounded-[32px] p-2 pl-4 flex items-end gap-2 relative transition-all">
          <button
            type="button"
            className="w-10 h-10 shrink-0 mb-1 flex items-center justify-center text-on-surface-variant hover:text-primary transition-colors"
            title="Attach file"
          >
            <Paperclip className="w-5 h-5" />
          </button>
          
          <textarea
            ref={textareaRef}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={disabled}
            placeholder={isEnded ? 'Session archived' : 'Ask anything...'}
            rows={1}
            className={cn(
              'flex-1 bg-transparent border-none focus:ring-0 text-sm py-4 min-h-[56px] resize-none overflow-hidden placeholder:text-outline font-medium w-full custom-scrollbar',
              'disabled:cursor-not-allowed disabled:opacity-50'
            )}
            style={{ maxHeight: MAX_TEXTAREA_HEIGHT }}
          />

          <div className="flex items-center gap-2 pr-1 mb-1 shrink-0">
            <button
              type="button"
              disabled={disabled}
              onClick={onVoiceModeToggle}
              className={cn(
                "w-10 h-10 flex items-center justify-center rounded-full transition-colors",
                voiceMode 
                  ? "bg-primary text-white" 
                  : "bg-surface-container-low text-on-surface-variant hover:bg-surface-container-high"
              )}
            >
              {voiceMode ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
            </button>
            
            {isLoading && onStop ? (
               <button
                 type="button"
                 onClick={onStop}
                 className="w-12 h-12 flex items-center justify-center rounded-full bg-error/10 text-error shadow-lg hover:scale-105 active:scale-95 transition-all"
               >
                 <Square className="w-5 h-5 fill-current" />
               </button>
            ) : (
              <button
                type="button"
                disabled={!canSend}
                onClick={handleSubmit}
                className={cn(
                  "w-12 h-12 flex items-center justify-center rounded-full shadow-lg transition-all",
                  canSend 
                    ? "bg-primary text-on-primary shadow-primary/30 hover:scale-105 active:scale-95" 
                    : "bg-surface-container-high text-outline cursor-not-allowed"
                )}
              >
                <ArrowUp className="w-6 h-6" strokeWidth={2.5} />
              </button>
            )}
          </div>
        </div>
        <div className="flex justify-center mt-3">
          <p className="text-[10px] text-outline font-semibold uppercase tracking-widest">
            Powered by Graspd Edu v1.0
          </p>
        </div>
      </div>
    </div>
  );
}
`;
fs.writeFileSync('src/features/tutoring/components/chat-input.tsx', code);
