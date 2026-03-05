/**
 * TypingIndicator
 *
 * Animated three-dot indicator shown while the AI is streaming.
 * Uses the `typing-dot` keyframe from keyframes.css.
 */

import { Bot } from 'lucide-react';

export function TypingIndicator() {
  return (
    <div className="flex items-start gap-3.5 max-w-4xl">
      {/* Bot avatar — dimmed to suggest "thinking" */}
      <div className="gradient-primary flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl opacity-70 shadow-md shadow-primary/15">
        <Bot size={18} className="text-inverse" />
      </div>

      {/* Dot bubble */}
      <div className="glass-panel flex h-11 w-20 items-center justify-center gap-1.5 rounded-2xl rounded-tl-sm border-primary/10">
        {[0, 200, 400].map((delay) => (
          <span
            key={delay}
            className="h-2 w-2 rounded-full bg-primary"
            style={{
              animation: 'typing-dot 1.4s ease-in-out infinite',
              animationDelay: `${delay}ms`,
            }}
          />
        ))}
      </div>
    </div>
  );
}
