/**
 * LCD表示パネル: 各軸角度とステータス表示
 */

import { useMemo } from 'react';
import { useRobotStore } from '../../stores/robotStore';
import { computeTCPTransform } from '../../kinematics/forwardKinematics';
import { getPosition } from '../../kinematics/transformMatrix';

export function DisplayPanel() {
  const jointAngles = useRobotStore((s) => s.jointAngles);
  const servoOn = useRobotStore((s) => s.servoOn);
  const speedMode = useRobotStore((s) => s.speedMode);
  const speedPercent = useRobotStore((s) => s.speedPercent);
  const deadmanPressed = useRobotStore((s) => s.deadmanPressed);

  const tcpPos = useMemo(() => {
    const transform = computeTCPTransform(jointAngles);
    return getPosition(transform);
  }, [jointAngles]);

  const speedLabel = { high: '高速', low: '低速', inch: '寸動' }[speedMode];

  return (
    <div className="bg-[#1a2810] border-2 border-gray-600 rounded-lg p-3 font-mono text-xs">
      {/* ステータスバー */}
      <div className="flex justify-between items-center mb-2 text-[10px]">
        <span className={`px-1.5 py-0.5 rounded ${servoOn ? 'bg-green-800 text-green-300' : 'bg-red-900 text-red-400'}`}>
          {servoOn ? 'SERVO ON' : 'SERVO OFF'}
        </span>
        <span className="text-green-400">{speedLabel} {speedPercent}%</span>
        <span className={`px-1.5 py-0.5 rounded ${deadmanPressed ? 'bg-yellow-800 text-yellow-300' : 'bg-gray-700 text-gray-500'}`}>
          {deadmanPressed ? 'ENABLE' : 'DISABLE'}
        </span>
      </div>

      {/* 関節角度表示 */}
      <div className="text-green-400 space-y-0.5">
        <div className="text-[10px] text-green-600 mb-1">◆ 軸座標 [deg]</div>
        {jointAngles.map((angle, i) => (
          <div key={i} className="flex justify-between">
            <span className="text-green-600">J{i + 1}:</span>
            <span>{angle >= 0 ? '+' : ''}{angle.toFixed(2)}</span>
          </div>
        ))}
      </div>

      {/* TCP位置表示 */}
      <div className="mt-2 pt-2 border-t border-green-900 text-green-400 space-y-0.5">
        <div className="text-[10px] text-green-600 mb-1">◆ TCP位置 [mm]</div>
        <div className="flex justify-between"><span className="text-green-600">X:</span><span>{tcpPos[0].toFixed(1)}</span></div>
        <div className="flex justify-between"><span className="text-green-600">Y:</span><span>{tcpPos[1].toFixed(1)}</span></div>
        <div className="flex justify-between"><span className="text-green-600">Z:</span><span>{tcpPos[2].toFixed(1)}</span></div>
      </div>
    </div>
  );
}
