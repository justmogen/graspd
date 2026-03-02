/* ── Static data consumed by dashboard cards ─────────────────── */

export const NAV_ITEMS = [
  { icon: 'dashboard', active: true },
  { icon: 'library_books', active: false },
  { icon: 'analytics', active: false },
  { icon: 'chat_bubble', active: false },
] as const;

export const WEEK_DAYS = [
  { label: 'Sun', date: 12, active: false, today: false },
  { label: 'Mon', date: 13, active: true, today: true },
  { label: 'Tue', date: 14, active: false, today: false },
  { label: 'Wed', date: 15, active: false, today: false },
  { label: 'Thu', date: 16, active: false, today: false },
] as const;

export type WeekDay = (typeof WEEK_DAYS)[number];

export const TOPICS = [
  {
    icon: 'public',
    iconBg: 'bg-blue-100',
    iconColor: 'text-blue-600',
    title: 'World History: Ancient Civilizations',
    meta: 'History • 30m left',
    progress: 75,
    progressColor: 'bg-primary',
    completed: false,
  },
  {
    icon: 'biotech',
    iconBg: 'bg-purple-100',
    iconColor: 'text-purple-600',
    title: 'Chemistry: Organic Compounds',
    meta: 'Science • 20m left',
    progress: 30,
    progressColor: 'bg-purple-500',
    completed: false,
  },
  {
    icon: 'calculate',
    iconBg: 'bg-orange-100',
    iconColor: 'text-orange-600',
    title: 'Algebra Basics',
    meta: 'Mathematics • Completed',
    progress: 100,
    progressColor: '',
    completed: true,
  },
] as const;
