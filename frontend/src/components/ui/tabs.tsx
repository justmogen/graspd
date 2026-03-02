import { useState } from 'react';

import type { ReactNode } from 'react';

/* ────────────────────────────────────────────────────────────────────────── */
/*  Tabs                                                                     */
/*  Horizontal tab strip with animated underline indicator.                  */
/*                                                                           */
/*  Usage:                                                                   */
/*    <Tabs                                                                  */
/*      items={[                                                             */
/*        { key: 'overview', label: 'Overview', content: <Overview /> },     */
/*        { key: 'activity', label: 'Activity', content: <Activity /> },     */
/*      ]}                                                                   */
/*    />                                                                     */
/* ────────────────────────────────────────────────────────────────────────── */

export interface TabItem {
  key: string;
  label: string;
  /** Optional icon rendered before the label. */
  icon?: ReactNode;
  content: ReactNode;
}

interface TabsProps {
  items: TabItem[];
  /** Controlled active key. When omitted, component is uncontrolled. */
  activeKey?: string;
  /** Callback fired when a tab is selected. */
  onTabChange?: (key: string) => void;
  className?: string;
}

export default function Tabs({
  items,
  activeKey: controlledKey,
  onTabChange,
  className = '',
}: TabsProps) {
  const [internalKey, setInternalKey] = useState(items[0]?.key ?? '');
  const activeKey = controlledKey ?? internalKey;

  const handleSelect = (key: string) => {
    if (!controlledKey) setInternalKey(key);
    onTabChange?.(key);
  };

  const activeItem = items.find((t) => t.key === activeKey) ?? items[0];

  return (
    <div className={className}>
      {/* Tab strip */}
      <div role="tablist" className="flex gap-1 border-b border-border-light">
        {items.map((tab) => {
          const isActive = tab.key === activeKey;
          return (
            <button
              key={tab.key}
              role="tab"
              type="button"
              aria-selected={isActive}
              onClick={() => handleSelect(tab.key)}
              className={[
                'relative inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium transition-colors duration-fast',
                isActive
                  ? 'text-primary'
                  : 'text-text-slate-muted hover:text-text-slate-dark',
              ].join(' ')}
            >
              {tab.icon}
              {tab.label}

              {/* Underline indicator */}
              {isActive && (
                <span className="absolute inset-x-0 -bottom-px h-0.5 rounded-full bg-primary" />
              )}
            </button>
          );
        })}
      </div>

      {/* Panel */}
      <div role="tabpanel" className="pt-4">
        {activeItem?.content}
      </div>
    </div>
  );
}
