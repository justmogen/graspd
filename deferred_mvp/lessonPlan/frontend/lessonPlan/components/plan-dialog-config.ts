/**
 * plan-dialog-config.ts
 *
 * All static metadata, the FormState interface, and form utility functions
 * for PlanDialog. Extracted to keep the component file under 200 lines.
 */

import type { LessonPlan, LessonPlanSubject, LessonPlanType } from '@/lib/lesson-plan-api';
import { dateToYMD } from '../data';

// ─── Static metadata ──────────────────────────────────────────────────────────

export const DIALOG_SUBJECTS: { value: LessonPlanSubject; label: string }[] = [
  { value: 'mathematics', label: 'Mathematics' },
  { value: 'english', label: 'English' },
  { value: 'kiswahili', label: 'Kiswahili' },
  { value: 'integrated_science', label: 'Integrated Science' },
  { value: 'social_studies', label: 'Social Studies' },
  { value: 'agriculture_and_nutrition', label: 'Agriculture & Nutrition' },
  { value: 'creative_arts_and_sports', label: 'Creative Arts & Sports' },
  { value: 'pre_technical_studies', label: 'Pre-Technical Studies' },
  { value: 'cre', label: 'CRE' },
  { value: 'ire', label: 'IRE' },
  { value: 'hre', label: 'HRE' },
  { value: 'general', label: 'General' },
];

export const DURATION_OPTIONS = [20, 40, 60, 90] as const;

export interface PlanTypeConfig {
  value: LessonPlanType;
  label: string;
  icon: string;
  desc: string;
  activeClass: string;
  idleClass: string;
}

export const PLAN_TYPES: PlanTypeConfig[] = [
  {
    value: 'tutoring',
    label: 'Tutoring',
    icon: 'school',
    desc: 'AI-guided Socratic session',
    activeClass: 'bg-primary text-white border-transparent shadow-sm',
    idleClass: 'bg-primary/8 text-primary border-primary/20 hover:bg-primary/12',
  },
  {
    value: 'quickfire',
    label: 'Quickfire',
    icon: 'bolt',
    desc: 'Rapid question drill',
    activeClass: 'bg-warning text-white border-transparent shadow-sm',
    idleClass: 'bg-warning/8 text-warning border-warning/20 hover:bg-warning/12',
  },
  {
    value: 'exam',
    label: 'Exam Prep',
    icon: 'quiz',
    desc: 'Simulated exam environment',
    activeClass: 'bg-accent-coral text-white border-transparent shadow-sm',
    idleClass:
      'bg-accent-coral/8 text-accent-coral border-accent-coral/20 hover:bg-accent-coral/12',
  },
  {
    value: 'general',
    label: 'General',
    icon: 'auto_stories',
    desc: 'Open study / review',
    activeClass: 'bg-foreground text-inverse border-transparent shadow-sm',
    idleClass: 'bg-raised text-muted border-border hover:text-foreground hover:bg-border',
  },
];

export const PLAN_TYPE_BADGE: Record<LessonPlanType, string> = {
  tutoring: 'bg-primary/10 text-primary',
  quickfire: 'bg-warning/10 text-warning',
  exam: 'bg-accent-coral/10 text-accent-coral',
  general: 'bg-raised text-muted',
};

export const PLAN_TYPE_ICON: Record<LessonPlanType, string> = {
  tutoring: 'school',
  quickfire: 'bolt',
  exam: 'quiz',
  general: 'auto_stories',
};

export const PLAN_TYPE_COLOR: Record<LessonPlanType, string> = {
  tutoring: 'text-primary',
  quickfire: 'text-warning',
  exam: 'text-accent-coral',
  general: 'text-muted',
};

// ─── Form state ───────────────────────────────────────────────────────────────

export interface FormState {
  title: string;
  subject: LessonPlanSubject;
  grade: string;
  durationMinutes: string;
  planType: LessonPlanType;
  scheduledDate: string;
  scheduledTime: string;
}

export const DEFAULT_FORM: FormState = {
  title: '',
  subject: 'mathematics',
  grade: '7',
  durationMinutes: '40',
  planType: 'tutoring',
  scheduledDate: '',
  scheduledTime: '',
};

export function planToForm(plan: LessonPlan): FormState {
  let scheduledDate = '';
  let scheduledTime = '';
  if (plan.scheduledAt) {
    const d = new Date(plan.scheduledAt);
    scheduledDate = dateToYMD(d);
    scheduledTime = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  }
  return {
    title: plan.title,
    subject: plan.subject,
    grade: String(plan.grade),
    durationMinutes: String(plan.durationMinutes),
    planType: plan.planType ?? 'tutoring',
    scheduledDate,
    scheduledTime,
  };
}

export function buildScheduledAt(scheduledDate: string, scheduledTime: string): string | null {
  if (!scheduledDate) return null;
  const time = scheduledTime || '00:00';
  const [y, mo, d] = scheduledDate.split('-').map(Number);
  const [h, mi] = time.split(':').map(Number);
  return new Date(y, mo - 1, d, h, mi, 0).toISOString();
}

export function computeEndTime(scheduledTime: string, durationMinutes: string): string {
  if (!scheduledTime) return '';
  const dur = Number(durationMinutes) || 40;
  const [h, m] = scheduledTime.split(':').map(Number);
  const endMinutes = h * 60 + m + dur;
  const endH = Math.floor(endMinutes / 60) % 24;
  const endM = endMinutes % 60;
  return `${String(endH).padStart(2, '0')}:${String(endM).padStart(2, '0')}`;
}

export function isPastDate(dateStr: string): boolean {
  if (!dateStr) return false;
  return dateStr < dateToYMD(new Date());
}
