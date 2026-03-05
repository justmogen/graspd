export interface Subject {
  id: string;
  label: string;
  icon: string; // lucide-react icon name reference
}

export const SUBJECTS: Subject[] = [
  { id: 'mathematics', label: 'Mathematics', icon: 'calculator' },
  { id: 'integrated_science', label: 'Integrated Science', icon: 'flask-conical' },
  { id: 'english', label: 'English', icon: 'book-open-text' },
  { id: 'kiswahili', label: 'Kiswahili', icon: 'languages' },
  { id: 'social_studies', label: 'Social Studies', icon: 'globe' },
  { id: 'agriculture_and_nutrition', label: 'Agriculture & Nutrition', icon: 'sprout' },
  { id: 'creative_arts_and_sports', label: 'Creative Arts & Sports', icon: 'palette' },
  { id: 'pre_technical_studies', label: 'Pre-Technical Studies', icon: 'wrench' },
  { id: 'cre', label: 'CRE', icon: 'church' },
];

/* ─── Topic tree ────────────────────────────────────────────── */

export interface SubStrand {
  id: string;
  label: string;
}

export interface Strand {
  id: string;
  label: string;
  subStrands: SubStrand[];
}

export interface TopicsResponse {
  grade: number;
  subject: string;
  strands: Strand[];
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt: number;
}

export type LearningStepStatus = 'completed' | 'active' | 'locked';

export interface LearningStep {
  id: string;
  label: string;
  status: LearningStepStatus;
  /** Human-readable detail, e.g. "Completed yesterday" */
  detail: string;
}
