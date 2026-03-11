/**
 * サーボON/OFF、原点復帰ボタン
 */

import { useRobotStore } from '../../stores/robotStore';

export function ModeSwitch() {
  const servoOn = useRobotStore((s) => s.servoOn);
  const setServoOn = useRobotStore((s) => s.setServoOn);
  const resetToHome = useRobotStore((s) => s.resetToHome);

  return (
    <div className="space-y-2">
      <div className="flex gap-2">
        {/* サーボON/OFF */}
        <button
          onClick={() => setServoOn(!servoOn)}
          className={`flex-1 py-2 rounded text-xs font-bold transition-colors
            ${servoOn
              ? 'bg-green-700 hover:bg-green-600 text-white ring-2 ring-green-400/30'
              : 'bg-red-800 hover:bg-red-700 text-red-300'
            }`}
        >
          {servoOn ? 'SERVO ON' : 'SERVO OFF'}
        </button>

        {/* 原点復帰 */}
        <button
          onClick={resetToHome}
          className="flex-1 py-2 rounded text-xs font-bold bg-gray-700 hover:bg-gray-600 text-gray-300 transition-colors"
        >
          原点復帰
        </button>
      </div>
    </div>
  );
}
