/**
 * 速度調整コントロール
 */

import { useRobotStore, type SpeedMode } from '../../stores/robotStore';

const SPEED_MODES: { mode: SpeedMode; label: string; color: string }[] = [
  { mode: 'high', label: '高速', color: 'bg-red-700 hover:bg-red-600' },
  { mode: 'low', label: '低速', color: 'bg-yellow-700 hover:bg-yellow-600' },
  { mode: 'inch', label: '寸動', color: 'bg-green-700 hover:bg-green-600' },
];

export function SpeedControl() {
  const speedMode = useRobotStore((s) => s.speedMode);
  const speedPercent = useRobotStore((s) => s.speedPercent);
  const setSpeedMode = useRobotStore((s) => s.setSpeedMode);
  const setSpeedPercent = useRobotStore((s) => s.setSpeedPercent);

  return (
    <div className="space-y-2">
      <div className="text-[10px] text-gray-400">速度設定</div>

      {/* 速度モード切替 */}
      <div className="flex gap-1">
        {SPEED_MODES.map(({ mode, label, color }) => (
          <button
            key={mode}
            onClick={() => setSpeedMode(mode)}
            className={`flex-1 py-1.5 rounded text-xs font-bold transition-colors
              ${speedMode === mode
                ? `${color} text-white ring-2 ring-white/30`
                : 'bg-gray-700 text-gray-400 hover:bg-gray-600'
              }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* 速度スライダー */}
      <div className="flex items-center gap-2">
        <input
          type="range"
          min={1}
          max={100}
          value={speedPercent}
          onChange={(e) => setSpeedPercent(Number(e.target.value))}
          className="flex-1 h-1.5 accent-blue-500"
        />
        <span className="text-xs text-gray-300 w-8 text-right">{speedPercent}%</span>
      </div>
    </div>
  );
}
