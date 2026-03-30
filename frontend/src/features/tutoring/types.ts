import type { ParsedAssistantContent } from '@/lib/conversation-api';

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

export interface RagSubject {
  id: string;
  slug: string;
  name: string;
  sortOrder: number;
}

export interface RagSubjectsResponse {
  subjects: RagSubject[];
}

export interface RagTopic {
  id: string;
  name: string;
  sortOrder: number;
  isActive: boolean;
}

export interface TopicsResponse {
  grade: number;
  subjectId: string;
  topics: RagTopic[];
}

export interface RagTaxonomySubject extends RagSubject {
  topics: RagTopic[];
}

export interface RagTaxonomyResponse {
  grade: number;
  subjects: RagTaxonomySubject[];
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt: string; // ISO string, matches backend DTO
  parsedContent?: ParsedAssistantContent | null;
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
