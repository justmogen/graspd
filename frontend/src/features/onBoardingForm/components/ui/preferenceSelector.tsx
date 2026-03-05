

import { FileText, ImageIcon, Puzzle, Gauge } from 'lucide-react';
import type { Pace, ContentFormat } from '../data';
import { PACE_OPTIONS, FORMAT_OPTIONS } from '../data';
import type { ElementType } from 'react';

// Icon map for content-format options (kept local — display concern)
const FORMAT_ICONS: Record<ContentFormat, ElementType> = {
  text:        FileText,
  visual:      ImageIcon,
  interactive: Puzzle,
};

interface Props {
  pace: Pace;
  format: ContentFormat;
  onChange: (field: 'pace' | 'format', value: string) => void;
}

export default function PreferenceSelector({ pace, format, onChange }: Props) {
  return (
    <section className="space-y-5">
      <h2 className="text-base font-bold text-foreground flex items-center gap-2">
        <Gauge className="text-primary w-5 h-5" />
        Learning Preferences
      </h2>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

        {/* ── Pace ── */}
        <fieldset className="space-y-2">
          <legend className="text-xs font-bold text-faint uppercase tracking-widest mb-3">
            Preferred Pace
          </legend>
          {PACE_OPTIONS.map((item) => (
            <div
              key={item.id}
              role="radio"
              aria-checked={pace === item.id ? 'true' : 'false'}
              tabIndex={0}
              onClick={() => onChange('pace', item.id)}
              onKeyDown={(e) =>
                (e.key === 'Enter' || e.key === ' ') && onChange('pace', item.id)
              }
              className={`
                flex items-center justify-between px-4 py-3 rounded-xl border-2
                cursor-pointer outline-none transition-all duration-200
                focus-visible:ring-2 focus-visible:ring-primary/30
                ${
                  pace === item.id
                    ? 'border-primary bg-primary-muted'
                    : 'border-border bg-surface hover:border-border-hover hover:bg-raised'
                }
              `}
            >
              <span
                className={`text-sm font-semibold ${
                  pace === item.id ? 'text-primary' : 'text-foreground'
                }`}
              >
                {item.label}
              </span>
              <span className="text-xs text-faint">{item.desc}</span>
            </div>
          ))}
        </fieldset>

        {/* ── Format ── */}
        <fieldset className="space-y-2">
          <legend className="text-xs font-bold text-faint uppercase tracking-widest mb-3">
            Content Format
          </legend>
          {FORMAT_OPTIONS.map((item) => {
            const Icon = FORMAT_ICONS[item.id];
            return (
              <div
                key={item.id}
                role="radio"
                aria-checked={format === item.id ? 'true' : 'false'}
                tabIndex={0}
                onClick={() => onChange('format', item.id)}
                onKeyDown={(e) =>
                  (e.key === 'Enter' || e.key === ' ') && onChange('format', item.id)
                }
                className={`
                  flex items-center justify-between px-4 py-3 rounded-xl border-2
                  cursor-pointer outline-none transition-all duration-200
                  focus-visible:ring-2 focus-visible:ring-primary/30
                  ${
                    format === item.id
                      ? 'border-primary bg-primary-muted'
                      : 'border-border bg-surface hover:border-border-hover hover:bg-raised'
                  }
                `}
              >
                <span
                  className={`text-sm font-semibold ${
                    format === item.id ? 'text-primary' : 'text-foreground'
                  }`}
                >
                  {item.label}
                </span>
                <Icon
                  className={`w-4 h-4 ${
                    format === item.id ? 'text-primary' : 'text-faint'
                  }`}
                />
              </div>
            );
          })}
        </fieldset>

      </div>
    </section>
  );
}
