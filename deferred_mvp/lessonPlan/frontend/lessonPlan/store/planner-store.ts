/**
 * Zustand store for Study Planner UI state.
 *
 * Manages ephemeral planner state: week offset, month offset, and view mode.
 * Persisted lesson plans live in the backend — this store is view-layer only.
 */

import { create } from 'zustand';

import type { CalendarViewMode } from '../types';

interface PlannerState {
  weekOffset: number; // 0 = current week
  monthOffset: number; // 0 = current month
  viewMode: CalendarViewMode;

  setWeekOffset: (offset: number) => void;
  goToToday: () => void;
  nextWeek: () => void;
  prevWeek: () => void;

  setMonthOffset: (offset: number) => void;
  goToThisMonth: () => void;
  nextMonth: () => void;
  prevMonth: () => void;

  setViewMode: (mode: CalendarViewMode) => void;
}

export const usePlannerStore = create<PlannerState>((set) => ({
  weekOffset: 0,
  monthOffset: 0,
  viewMode: 'month',

  setWeekOffset: (offset) => set({ weekOffset: offset }),
  goToToday: () => set({ weekOffset: 0 }),
  nextWeek: () => set((s) => ({ weekOffset: s.weekOffset + 1 })),
  prevWeek: () => set((s) => ({ weekOffset: s.weekOffset - 1 })),

  setMonthOffset: (offset) => set({ monthOffset: offset }),
  goToThisMonth: () => set({ monthOffset: 0 }),
  nextMonth: () => set((s) => ({ monthOffset: s.monthOffset + 1 })),
  prevMonth: () => set((s) => ({ monthOffset: s.monthOffset - 1 })),

  setViewMode: (mode) => set({ viewMode: mode }),
}));
