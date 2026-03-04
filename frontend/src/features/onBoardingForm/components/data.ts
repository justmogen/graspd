
// 1. Define the irregulars and the regulars separately
type IrregularGrade = '1st' | '2nd' | '3rd';
type RegularGrade = `${4 | 5 | 6 | 7 | 8 | 9 | 10}th`;

// 2. Combine them into a single type
export type Grade = IrregularGrade | RegularGrade;

export interface Subject {
  id: string;
  label: string;
  icon: string;
}

export const GRADES: Grade[] = [
  '1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th', '9th', '10th',
];

export const SUBJECTS: Subject[] = [
  { id: 'math', label: 'Mathematics', icon: 'functions' },
  { id: 'pre-tech', label: 'Pre-Technical Studies', icon: 'construction' },
  { id: 'kiswahili', label: 'Kiswahili', icon: 'translate' },
  { id: 'lang-act', label: 'Language Activities', icon: 'forum' },
  { id: 'int-science', label: 'Integrated Science', icon: 'biotech' },
  { id: 'cre', label: 'CRE', icon: 'auto_stories' },
  { id: 'ire', label: 'IRE', icon: 'menu_book' },
  { id: 'arts-sports', label: 'Creative Arts & Sports', icon: 'theater_comedy' },
  { id: 'agri', label: 'Agriculture', icon: 'potted_plant' },
];