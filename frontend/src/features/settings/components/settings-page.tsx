/**
 * SettingsPage — Account settings layout orchestrator.
 *
 * Each section lives in its own component; this file is responsible only for
 * the overall page shell, header, bento grid layout, and footer.
 *
 * Component map
 *   ProfileCard         → profile-card.tsx
 *   SubscriptionCard    → subscription-card.tsx
 *   LearningPrefsCard   → learning-prefs-card.tsx
 *   AccessibilityCard   → accessibility-card.tsx
 *   SecurityCard        → security-card.tsx
 *   SettingsFooter      → settings-footer.tsx
 *
 * Shared primitives
 *   SectionCard, Toggle, SettingRow  → section-card.tsx / settings-toggle.tsx
 */

import { TopBar } from '@/components/ui/top-bar';

import { ProfileCard } from './profile-card';
import { SubscriptionCard } from './subscription-card';
import { LearningPrefsCard } from './learning-prefs-card';
import { AccessibilityCard } from './accessibility-card';
import { SecurityCard } from './security-card';
import { SettingsFooter } from './settings-footer';

export function SettingsPage() {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <TopBar center={<span className="text-sm font-medium text-muted">Settings</span>} />

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6 lg:max-w-7xl lg:px-16 lg:py-12">
        {/* ── Page Header ── */}
        <div className="mb-8">
          <h1 className="font-display text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
            Account Settings
          </h1>
          <p className="mt-1 text-sm text-muted">
            Manage your learning experience and preferences.
          </p>
        </div>

        {/* ── Bento Grid ── */}
        <div className="grid grid-cols-1 gap-5 md:grid-cols-12 lg:gap-7">
          {/* Row 1: Profile (8) + Subscription (4) */}
          <ProfileCard />
          <SubscriptionCard />

          {/* Row 2: Learning Prefs (5) + Accessibility + Security stacked (7) */}
          <LearningPrefsCard />

          <div className="flex flex-col gap-5 md:col-span-7">
            <AccessibilityCard />
            <SecurityCard />
          </div>
        </div>
      </main>

      <SettingsFooter />
    </div>
  );
}
