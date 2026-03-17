/**
 * Constants and subject metadata for the Study Planner feature.
 *
 * Subject colors use design-system tokens from index.css.
 * These map to CBC (Competency Based Curriculum) subjects.
 */

interface SubjectColor {
  label: string;
  icon: string;
  /** Tailwind classes for the left-border accent on calendar blocks. */
  border: string;
  /** Tailwind classes for the light background fill. */
  bg: string;
  /** Tailwind text color class. */
  text: string;
  /** Tailwind dot / indicator color. */
  dot: string;
}

const SUBJECT_COLORS: Record<string, SubjectColor> = {
  mathematics: {
    label: 'Mathematics',
    icon: 'calculate',
    border: 'border-primary',
    bg: 'bg-primary/8',
    text: 'text-primary',
    dot: 'bg-primary',
  },
  integrated_science: {
    label: 'Integrated Science',
    icon: 'science',
    border: 'border-accent-green',
    bg: 'bg-accent-green/8',
    text: 'text-accent-green',
    dot: 'bg-accent-green',
  },
  english: {
    label: 'English',
    icon: 'menu_book',
    border: 'border-accent-coral',
    bg: 'bg-accent-coral/8',
    text: 'text-accent-coral',
    dot: 'bg-accent-coral',
  },
  kiswahili: {
    label: 'Kiswahili',
    icon: 'translate',
    border: 'border-accent-blue',
    bg: 'bg-accent-blue/8',
    text: 'text-accent-blue',
    dot: 'bg-accent-blue',
  },
  social_studies: {
    label: 'Social Studies',
    icon: 'public',
    border: 'border-warning',
    bg: 'bg-warning/8',
    text: 'text-warning',
    dot: 'bg-warning',
  },
  agriculture_and_nutrition: {
    label: 'Agriculture',
    icon: 'eco',
    border: 'border-accent-green',
    bg: 'bg-accent-green/8',
    text: 'text-accent-green',
    dot: 'bg-accent-green',
  },
  creative_arts_and_sports: {
    label: 'Creative Arts',
    icon: 'palette',
    border: 'border-accent-coral',
    bg: 'bg-accent-coral/8',
    text: 'text-accent-coral',
    dot: 'bg-accent-coral',
  },
  pre_technical_studies: {
    label: 'Pre-Tech',
    icon: 'construction',
    border: 'border-muted',
    bg: 'bg-raised',
    text: 'text-muted',
    dot: 'bg-muted',
  },
  cre: {
    label: 'CRE',
    icon: 'church',
    border: 'border-accent-blue',
    bg: 'bg-accent-blue/8',
    text: 'text-accent-blue',
    dot: 'bg-accent-blue',
  },
  ire: {
    label: 'IRE',
    icon: 'mosque',
    border: 'border-accent-blue',
    bg: 'bg-accent-blue/8',
    text: 'text-accent-blue',
    dot: 'bg-accent-blue',
  },
  hre: {
    label: 'HRE',
    icon: 'temple_hindu',
    border: 'border-accent-coral',
    bg: 'bg-accent-coral/8',
    text: 'text-accent-coral',
    dot: 'bg-accent-coral',
  },
  general: {
    label: 'General',
    icon: 'school',
    border: 'border-muted',
    bg: 'bg-raised',
    text: 'text-muted',
    dot: 'bg-muted',
  },
};

const FALLBACK_COLOR: SubjectColor = {
  label: 'Subject',
  icon: 'school',
  border: 'border-muted',
  bg: 'bg-raised',
  text: 'text-muted',
  dot: 'bg-muted',
};

export function getSubjectColor(subject: string): SubjectColor {
  return SUBJECT_COLORS[subject] ?? FALLBACK_COLOR;
}

// ─── Calendar utilities ───────────────────────────────────────────────────────

/** Returns Mon–Sun dates for the given week offset from the current week. */
export function getWeekDates(offset: number): Date[] {
  const now = new Date();
  const day = now.getDay(); // 0 = Sun
  const monday = new Date(now);
  monday.setDate(now.getDate() - (day === 0 ? 6 : day - 1) + offset * 7);
  monday.setHours(0, 0, 0, 0);
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    return d;
  });
}

export function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

/** Format a Date as "Mon 15" */
export function formatDayHeader(date: Date): { dow: string; day: string } {
  const dow = date.toLocaleDateString('en-US', { weekday: 'short' });
  return { dow, day: String(date.getDate()) };
}

/** Convert a Date to YYYY-MM-DD string in local time. */
export function dateToYMD(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Returns 42 dates (6 weeks × 7 days) for the monthly calendar grid,
 * starting on the Monday of the week that contains the 1st of the month.
 */
export function getMonthCalendarDates(monthOffset: number): Date[] {
  const now = new Date();
  const firstOfMonth = new Date(now.getFullYear(), now.getMonth() + monthOffset, 1);
  const dow = firstOfMonth.getDay(); // 0 = Sun
  const backDays = dow === 0 ? 6 : dow - 1; // steps back to reach Monday
  const start = new Date(firstOfMonth);
  start.setDate(firstOfMonth.getDate() - backDays);
  return Array.from({ length: 42 }, (_, i) => {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    return d;
  });
}

/** Returns the display label for a given month offset, e.g. "March 2026". */
export function getMonthLabel(monthOffset: number): string {
  const now = new Date();
  const d = new Date(now.getFullYear(), now.getMonth() + monthOffset, 1);
  return d.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
}

/** Returns { year, month } for the target month (month is 0-indexed). */
export function getMonthYear(monthOffset: number): { year: number; month: number } {
  const now = new Date();
  const d = new Date(now.getFullYear(), now.getMonth() + monthOffset, 1);
  return { year: d.getFullYear(), month: d.getMonth() };
}
