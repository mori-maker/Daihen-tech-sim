/**
 * ロボット状態管理（Zustand）
 */

import { create } from 'zustand';
import { clampJointAngle } from '../kinematics/jointLimits';

export type SpeedMode = 'high' | 'low' | 'inch';

interface RobotState {
  // 各軸角度 [deg]
  jointAngles: number[];
  // サーボ状態
  servoOn: boolean;
  // 速度モード
  speedMode: SpeedMode;
  // 速度倍率 (0-100%)
  speedPercent: number;
  // デッドマンスイッチ状態
  deadmanPressed: boolean;

  // アクション
  setJointAngle: (index: number, angleDeg: number) => void;
  jogJoint: (index: number, deltaDeg: number) => void;
  setServoOn: (on: boolean) => void;
  setSpeedMode: (mode: SpeedMode) => void;
  setSpeedPercent: (percent: number) => void;
  setDeadmanPressed: (pressed: boolean) => void;
  resetToHome: () => void;
}

const HOME_ANGLES = [0, 0, 0, 0, 0, 0];

export const useRobotStore = create<RobotState>((set) => ({
  jointAngles: [...HOME_ANGLES],
  servoOn: false,
  speedMode: 'low',
  speedPercent: 50,
  deadmanPressed: false,

  setJointAngle: (index, angleDeg) =>
    set((state) => {
      const newAngles = [...state.jointAngles];
      newAngles[index] = clampJointAngle(index, angleDeg);
      return { jointAngles: newAngles };
    }),

  jogJoint: (index, deltaDeg) =>
    set((state) => {
      const newAngles = [...state.jointAngles];
      newAngles[index] = clampJointAngle(index, newAngles[index] + deltaDeg);
      return { jointAngles: newAngles };
    }),

  setServoOn: (on) => set({ servoOn: on }),
  setSpeedMode: (mode) => set({ speedMode: mode }),
  setSpeedPercent: (percent) => set({ speedPercent: Math.max(1, Math.min(100, percent)) }),
  setDeadmanPressed: (pressed) => set({ deadmanPressed: pressed }),
  resetToHome: () => set({ jointAngles: [...HOME_ANGLES] }),
}));
