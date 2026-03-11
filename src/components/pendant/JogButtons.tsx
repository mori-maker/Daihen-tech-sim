/**
 * ジョグ送りボタン: 各軸 ±ボタン（12個）
 * mousedown中にrAFループで角度を更新
 */

import { useCallback, useEffect, useRef } from 'react';
import { useRobotStore } from '../../stores/robotStore';

// 速度モードごとのジョグ速度 [deg/frame @60fps]
const JOG_SPEEDS = {
  high: 2.0,
  low: 0.5,
  inch: 0.1,
};

const JOINT_LABELS = ['J1 旋回', 'J2 下腕', 'J3 上腕', 'J4 手首旋', 'J5 手首曲', 'J6 手首回'];

export function JogButtons() {
  const jogJoint = useRobotStore((s) => s.jogJoint);
  const servoOn = useRobotStore((s) => s.servoOn);
  const speedMode = useRobotStore((s) => s.speedMode);
  const speedPercent = useRobotStore((s) => s.speedPercent);
  const deadmanPressed = useRobotStore((s) => s.deadmanPressed);

  const jogEnabled = servoOn && deadmanPressed;

  return (
    <div className="space-y-1.5">
      <div className="text-[10px] text-gray-400 mb-1">
        ジョグ操作 {!jogEnabled && <span className="text-red-400">（サーボON + デッドマン必要）</span>}
      </div>
      {JOINT_LABELS.map((label, i) => (
        <div key={i} className="flex items-center gap-1">
          <span className="text-[10px] text-gray-400 w-16 text-right">{label}</span>
          <JogButton
            jointIndex={i}
            direction={-1}
            label="−"
            enabled={jogEnabled}
            speedMode={speedMode}
            speedPercent={speedPercent}
            jogJoint={jogJoint}
          />
          <JogButton
            jointIndex={i}
            direction={1}
            label="＋"
            enabled={jogEnabled}
            speedMode={speedMode}
            speedPercent={speedPercent}
            jogJoint={jogJoint}
          />
        </div>
      ))}
    </div>
  );
}

function JogButton({
  jointIndex,
  direction,
  label,
  enabled,
  speedMode,
  speedPercent,
  jogJoint,
}: {
  jointIndex: number;
  direction: 1 | -1;
  label: string;
  enabled: boolean;
  speedMode: 'high' | 'low' | 'inch';
  speedPercent: number;
  jogJoint: (index: number, delta: number) => void;
}) {
  const animRef = useRef<number>(0);
  const pressedRef = useRef(false);

  const speed = JOG_SPEEDS[speedMode] * (speedPercent / 100) * direction;

  const startJog = useCallback(() => {
    if (!enabled) return;
    pressedRef.current = true;

    const animate = () => {
      if (!pressedRef.current) return;
      jogJoint(jointIndex, speed);
      animRef.current = requestAnimationFrame(animate);
    };
    animRef.current = requestAnimationFrame(animate);
  }, [enabled, jointIndex, speed, jogJoint]);

  const stopJog = useCallback(() => {
    pressedRef.current = false;
    cancelAnimationFrame(animRef.current);
  }, []);

  // コンポーネントアンマウント時にクリーンアップ
  useEffect(() => {
    return () => {
      pressedRef.current = false;
      cancelAnimationFrame(animRef.current);
    };
  }, []);

  return (
    <button
      onMouseDown={startJog}
      onMouseUp={stopJog}
      onMouseLeave={stopJog}
      onTouchStart={startJog}
      onTouchEnd={stopJog}
      disabled={!enabled}
      className={`w-10 h-8 rounded text-sm font-bold transition-colors select-none
        ${enabled
          ? 'bg-gray-700 hover:bg-gray-600 active:bg-blue-700 text-white cursor-pointer'
          : 'bg-gray-800 text-gray-600 cursor-not-allowed'
        }`}
    >
      {label}
    </button>
  );
}
