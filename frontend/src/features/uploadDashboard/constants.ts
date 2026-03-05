/**
 * Shared curriculum metadata constants used across the upload dashboard.
 *
 * `value` fields match the backend Zod enums in admin.schema.ts exactly.
 * `label` fields are the human-readable versions shown in the UI.
 *
 * Keeping them here means one place to update when the curriculum changes.
 */

// ─── Grade ────────────────────────────────────────────────────────────────────

// Backend expects a number 4-10
export const GRADE_OPTIONS = [
  { label: 'Grade 4',  value: 4  },
  { label: 'Grade 5',  value: 5  },
  { label: 'Grade 6',  value: 6  },
  { label: 'Grade 7',  value: 7  },
  { label: 'Grade 8',  value: 8  },
  { label: 'Grade 9',  value: 9  },
  { label: 'Grade 10', value: 10 },
] as const;

// ─── Subject ──────────────────────────────────────────────────────────────────

// Backend enum: SubjectSchema in admin.schema.ts
export const SUBJECT_OPTIONS = [
  { label: 'Mathematics',              value: 'mathematics' },
  { label: 'English',                  value: 'english' },
  { label: 'Kiswahili',                value: 'kiswahili' },
  { label: 'Integrated Science',       value: 'integrated_science' },
  { label: 'Social Studies',           value: 'social_studies' },
  { label: 'Agriculture & Nutrition',  value: 'agriculture_and_nutrition' },
  { label: 'Creative Arts & Sports',   value: 'creative_arts_and_sports' },
  { label: 'Pre-Technical Studies',    value: 'pre_technical_studies' },
  { label: 'CRE',                      value: 'cre' },
  { label: 'IRE',                      value: 'ire' },
  { label: 'HRE',                      value: 'hre' },
  { label: 'General',                  value: 'general' },
] as const;

// ─── Content Type ─────────────────────────────────────────────────────────────

// Backend enum: ContentTypeSchema in admin.schema.ts
export const CONTENT_TYPE_OPTIONS = [
  { label: 'Curriculum Design',    value: 'curriculum_design' },
  { label: 'Notes',                value: 'notes' },
  { label: 'Scheme of Work',       value: 'scheme_of_work' },
  { label: 'Lesson Plan',          value: 'lesson_plan' },
  { label: 'KNEC Exam',            value: 'knec_exam' },
  { label: 'KNEC Scoring Guide',   value: 'knec_scoring_guide' },
] as const;

// ─── Derived types ────────────────────────────────────────────────────────────

export type GradeValue   = (typeof GRADE_OPTIONS)[number]['value'];
export type SubjectValue = (typeof SUBJECT_OPTIONS)[number]['value'];
export type ContentTypeValue = (typeof CONTENT_TYPE_OPTIONS)[number]['value'];
