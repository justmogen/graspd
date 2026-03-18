/**
 * profile-editor.ts — All form state logic for the profile page.
 *
 * Pure TypeScript (no JSX). Exports:
 *   - FormState / EditorState / EditorAction types
 *   - editorReducer
 *   - profileToForm, isDirty, buildPayload helpers
 */

import type { StudentProfile, ProfileUpdatePayload } from '../types';

// ─── Types ────────────────────────────────────────────────────────────────────

export interface FormState {
  firstName: string;
  lastName: string;
  schoolName: string;
  /** Kept as string so the <input type="number"> stays controlled; parsed on save. */
  grade: string;
  learningGoal: StudentProfile['learningGoal'];
  defaultMode: StudentProfile['defaultMode'];
}

/** Both snapshots live in the same reducer so a single dispatch keeps them in sync. */
export interface EditorState {
  current: FormState;
  /** Server-confirmed snapshot — used for dirty-checking and discard. */
  saved: FormState | null;
}

export type EditorAction =
  | { type: 'init'; initial: FormState }
  | { type: 'set'; field: keyof FormState; value: string }
  | { type: 'setLearningGoal'; value: StudentProfile['learningGoal'] }
  | { type: 'setDefaultMode'; value: StudentProfile['defaultMode'] }
  | { type: 'saved'; updated: FormState }
  | { type: 'discard' };

// ─── Constants ────────────────────────────────────────────────────────────────

export const EMPTY_FORM: FormState = {
  firstName: '',
  lastName: '',
  schoolName: '',
  grade: '',
  learningGoal: null,
  defaultMode: null,
};

// ─── Reducer ──────────────────────────────────────────────────────────────────

export function editorReducer(state: EditorState, action: EditorAction): EditorState {
  switch (action.type) {
    case 'init':
      return { current: action.initial, saved: action.initial };
    case 'set':
      return { ...state, current: { ...state.current, [action.field]: action.value } };
    case 'setLearningGoal':
      return { ...state, current: { ...state.current, learningGoal: action.value } };
    case 'setDefaultMode':
      return { ...state, current: { ...state.current, defaultMode: action.value } };
    case 'saved':
      return { current: action.updated, saved: action.updated };
    case 'discard':
      return { ...state, current: state.saved ?? state.current };
    default:
      return state;
  }
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

export function profileToForm(p: StudentProfile): FormState {
  return {
    firstName: p.firstName ?? '',
    lastName: p.lastName ?? '',
    schoolName: p.schoolName ?? '',
    grade: p.grade != null ? String(p.grade) : '',
    learningGoal: p.learningGoal,
    defaultMode: p.defaultMode,
  };
}

export function isDirty(saved: FormState, current: FormState): boolean {
  return JSON.stringify(saved) !== JSON.stringify(current);
}

export function buildPayload(saved: FormState, current: FormState): ProfileUpdatePayload {
  const patch: ProfileUpdatePayload = {};
  if (current.firstName !== saved.firstName) patch.firstName = current.firstName;
  if (current.lastName !== saved.lastName) patch.lastName = current.lastName || null;
  if (current.schoolName !== saved.schoolName) patch.schoolName = current.schoolName || null;
  if (current.grade !== saved.grade) {
    const n = parseInt(current.grade, 10);
    if (!isNaN(n)) patch.grade = n;
  }
  if (current.learningGoal !== saved.learningGoal)
    patch.learningGoal = current.learningGoal ?? undefined;
  if (current.defaultMode !== saved.defaultMode)
    patch.defaultMode = current.defaultMode ?? undefined;
  return patch;
}
