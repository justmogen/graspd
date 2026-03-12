export interface Subject {
  id: string;
  label: string;
  icon: string; // lucide-react icon name reference
}

export const SUBJECTS: Subject[] = [
  { id: 'mathematics', label: 'Mathematics', icon: 'calculate' },
  { id: 'integrated_science', label: 'Integrated Science', icon: 'science' },
  { id: 'english', label: 'English', icon: 'menu_book' },
  { id: 'kiswahili', label: 'Kiswahili', icon: 'translate' },
  { id: 'social_studies', label: 'Social Studies', icon: 'public' },
  { id: 'agriculture_and_nutrition', label: 'Agriculture & Nutrition', icon: 'eco' },
  { id: 'creative_arts_and_sports', label: 'Creative Arts & Sports', icon: 'palette' },
  { id: 'pre_technical_studies', label: 'Pre-Technical Studies', icon: 'construction' },
  { id: 'cre', label: 'CRE', icon: 'church' },
  { id: 'ire', label: 'IRE', icon: 'mosque' },
  { id: 'hre', label: 'HRE', icon: 'temple_hindu' },
];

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

/* ─── Strand context (from /api/rag/strand-context) ─────────── */

export interface StrandSection {
  heading: string | null;
  content: string;
}

export interface StrandContextResponse {
  strand: string;
  grade: number;
  subject: string;
  sections: StrandSection[];
}
