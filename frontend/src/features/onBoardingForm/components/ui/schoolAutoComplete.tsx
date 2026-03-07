//searchable dropdown for school names in the seed list

import { useCallback, useEffect, useRef, useState } from 'react';

import { School, Search } from 'lucide-react';

import { cn } from '@/lib/cn';

import { SCHOOL_SEED } from '../data';

// ─── Types ──────────────────────────────────────────────────────────────────

interface SchoolAutocompleteProps {
  value: string;
  onChange: (value: string) => void;
}

// ─── Component ──────────────────────────────────────────────────────────────

export function SchoolAutocomplete({ value, onChange }: SchoolAutocompleteProps) {
  const [query, setQuery] = useState(value);
  const [open, setOpen] = useState(false);
  const [highlightedIdx, setHighlightedIdx] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const dropdownId = 'school-autocomplete-dropdown';
  const inputId = 'school-search-input';

  const filtered =
    query.length >= 2
      ? SCHOOL_SEED.filter((s) => s.toLowerCase().includes(query.toLowerCase())).slice(0, 7)
      : [];
  const showDropdown = open && query.length >= 2;

  const handleSelect = useCallback(
    (school: string) => {
      setQuery(school);
      onChange(school);
      setOpen(false);
    },
    [onChange],
  );

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const v = e.target.value;
    setQuery(v);
    onChange(v);
    setOpen(true);
    setHighlightedIdx(0);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!showDropdown) return;
    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setHighlightedIdx((i) => Math.min(i + 1, filtered.length - 1));
        break;
      case 'ArrowUp':
        e.preventDefault();
        setHighlightedIdx((i) => Math.max(i - 1, 0));
        break;
      case 'Enter':
        if (filtered[highlightedIdx]) handleSelect(filtered[highlightedIdx]);
        break;
      case 'Escape':
        setOpen(false);
        break;
    }
  };

  useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  return (
    <div ref={containerRef} className="relative">
      {/* Input */}
      <div className="relative">
        <div className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-faint">
          <Search size={16} />
        </div>
        <input
          id={inputId}
          value={query}
          onChange={handleChange}
          onFocus={() => setOpen(true)}
          onKeyDown={handleKeyDown}
          placeholder="Search or type your school name…"
          autoComplete="on"
          role="combobox"
          aria-expanded={showDropdown}
          aria-autocomplete="list"
          aria-controls={dropdownId}
          aria-haspopup="listbox"
          className={cn(
            'h-12 w-full rounded-xl border border-border bg-surface pl-10 pr-4 py-3 text-sm text-foreground',
            'placeholder:text-faint',
            'transition-colors hover:border-border-hover',
            'focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20',
          )}
        />
      </div>

      {/* Dropdown */}
      {showDropdown && (
        <div
          id={dropdownId}
          className="absolute left-0 right-0 top-full z-50 mt-1.5 overflow-hidden rounded-xl border border-border bg-surface shadow-float"
          role="listbox"
        >
          {filtered.length > 0 ? (
            <>
              {filtered.map((school, i) => (
                <button
                  key={school}
                  type="button"
                  role="option"
                  aria-selected={i === highlightedIdx}
                  onMouseDown={() => handleSelect(school)}
                  onMouseEnter={() => setHighlightedIdx(i)}
                  className={cn(
                    'flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm font-medium transition-colors',
                    i === highlightedIdx
                      ? 'bg-raised text-foreground'
                      : 'text-muted hover:bg-raised/60',
                  )}
                >
                  <School size={14} className="shrink-0 text-faint" />
                  {school}
                </button>
              ))}
              <div className="border-t border-border px-4 py-2 text-xs text-faint">
                Not seeing your school? Just type the full name above.
              </div>
            </>
          ) : (
            <div className="px-4 py-3.5 text-sm text-muted">
              No matches — your typed name will be used directly.
            </div>
          )}
        </div>
      )}
    </div>
  );
}
