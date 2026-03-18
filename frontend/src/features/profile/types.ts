/** Profile shape matching the backend GET /api/me response. */
export interface StudentProfile {
  id: string;
  userId: string;
  email: string;
  firstName: string;
  lastName: string | null;
  schoolName: string | null;
  grade: number | null;
  curriculumType: 'cbc_primary' | 'cbc_junior_secondary' | 'kcse_secondary' | null;
  learningGoal: 'deep_understanding' | 'exam_readiness' | 'both' | null;
  defaultMode: 'deep_dive' | 'quickfire' | null;
  role: 'student' | 'admin';
  onboardingCompletedAt: string | null;
  lastActiveAt: string | null;
  createdAt: string;
  updatedAt: string;
}

/** Fields the user can update via PATCH /api/me */
export type ProfileUpdatePayload = Partial<
  Pick<
    StudentProfile,
    'firstName' | 'lastName' | 'schoolName' | 'grade' | 'learningGoal' | 'defaultMode'
  >
>;
