/**
 * ティーチプログラム状態管理（Phase 2 用プレースホルダー）
 */

import { create } from 'zustand';

export interface TeachPoint {
  id: number;
  name: string;
  jointAngles: number[];
}

interface ProgramState {
  points: TeachPoint[];
  addPoint: (name: string, jointAngles: number[]) => void;
  removePoint: (id: number) => void;
  clearAll: () => void;
}

let nextId = 1;

export const useProgramStore = create<ProgramState>((set) => ({
  points: [],

  addPoint: (name, jointAngles) =>
    set((state) => ({
      points: [...state.points, { id: nextId++, name, jointAngles: [...jointAngles] }],
    })),

  removePoint: (id) =>
    set((state) => ({
      points: state.points.filter((p) => p.id !== id),
    })),

  clearAll: () => set({ points: [] }),
}));
