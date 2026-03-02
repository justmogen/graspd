/** Rough token estimate (1 token ≈ 4 chars). */
export const estimateTokens = (text: string) => Math.ceil(text.length / 4);

/** Human-readable subject display names. */
export const SUBJECT_LABELS: Record<string, string> = {
  mathematics: 'Mathematics',
  integrated_science: 'Integrated Science',
  social_studies: 'Social Studies',
  agriculture_and_nutrition: 'Agriculture & Nutrition',
  creative_arts_and_sports: 'Creative Arts & Sports',
  pre_technical_studies: 'Pre-Technical Studies',
  cre: 'CRE', ire: 'IRE', hre: 'HRE',
  english: 'English', kiswahili: 'Kiswahili', general: 'General',
};
