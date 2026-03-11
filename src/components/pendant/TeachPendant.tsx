/**
 * ティーチペンダント全体コンポーネント
 * デッドマンスイッチ（スペースキー）の管理もここで行う
 */

import { useEffect } from 'react';
import { useRobotStore } from '../../stores/robotStore';
import { DisplayPanel } from './DisplayPanel';
import { JogButtons } from './JogButtons';
import { SpeedControl } from './SpeedControl';
import { ModeSwitch } from './ModeSwitch';

export function TeachPendant() {
  const setDeadmanPressed = useRobotStore((s) => s.setDeadmanPressed);
  const deadmanPressed = useRobotStore((s) => s.deadmanPressed);

  // スペースキーでデッドマンスイッチ
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' && !e.repeat) {
        e.preventDefault();
        setDeadmanPressed(true);
      }
    };
    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        e.preventDefault();
        setDeadmanPressed(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [setDeadmanPressed]);

  return (
    <div className="h-full flex flex-col bg-[#16213e] border-r border-gray-700">
      {/* ヘッダー */}
      <div className="px-3 py-2 bg-[#0f3460] border-b border-gray-700">
        <h2 className="text-sm font-bold text-blue-300">DAIHEN FD-B6</h2>
        <p className="text-[10px] text-gray-400">ティーチペンダント</p>
      </div>

      {/* コンテンツ */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        <DisplayPanel />
        <ModeSwitch />
        <SpeedControl />
        <JogButtons />
      </div>

      {/* デッドマンスイッチ説明 */}
      <div className="px-3 py-2 border-t border-gray-700">
        <div className={`text-center text-[10px] py-1.5 rounded transition-colors
          ${deadmanPressed
            ? 'bg-yellow-800 text-yellow-300'
            : 'bg-gray-800 text-gray-500'
          }`}
        >
          {deadmanPressed ? '⚡ デッドマン ON（Space）' : '🔒 Space長押し = デッドマンスイッチ'}
        </div>
      </div>
    </div>
  );
}
