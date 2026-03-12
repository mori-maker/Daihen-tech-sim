/**
 * 直線補完（MOVL）
 * P1→P2 を Cartesian 空間で 1mm 間隔に分割し、
 * 各ウェイポイントの IK を解いて関節角度軌道を生成する
 */

import {
  type Matrix3,
  type Vector3,
  rotationToQuaternion,
  quaternionToRotation,
  slerpQuaternion,
} from './rotationUtils';
import { solveIK } from './inverseKinematics';

export interface Pose {
  position: Vector3; // [mm]
  rotation: Matrix3;
}

/**
 * 2点間を 1mm 間隔で直線補完したポーズ列を生成
 * 位置: 線形補完 / 姿勢: SLERP
 * @returns 始点〜終点を含むポーズ配列
 */
export function interpolatePoses(start: Pose, end: Pose, stepMm = 1): Pose[] {
  const dp: Vector3 = [
    end.position[0] - start.position[0],
    end.position[1] - start.position[1],
    end.position[2] - start.position[2],
  ];
  const dist = Math.sqrt(dp[0]**2 + dp[1]**2 + dp[2]**2);

  if (dist < 1e-6) return [{ ...start }];

  const steps = Math.max(1, Math.ceil(dist / stepMm));
  const q1 = rotationToQuaternion(start.rotation);
  const q2 = rotationToQuaternion(end.rotation);

  const poses: Pose[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const position: Vector3 = [
      start.position[0] + dp[0] * t,
      start.position[1] + dp[1] * t,
      start.position[2] + dp[2] * t,
    ];
    const rotation = quaternionToRotation(slerpQuaternion(q1, q2, t));
    poses.push({ position, rotation });
  }

  return poses;
}

export interface TrajectoryResult {
  /** 各ウェイポイントの関節角度 [deg] 配列 */
  trajectory: number[][];
  /** IK が許容誤差を超えて失敗したステップ番号（null = 全成功） */
  failedStep: number | null;
}

/**
 * 直線補完軌道の関節角度列を生成
 * @param startAngles 現在の関節角度 [deg]（IK のウォームスタートに使用）
 * @param startPose 始点ポーズ（FK(startAngles) と一致させること）
 * @param endPose 終点ポーズ
 */
export function generateTrajectory(
  startAngles: number[],
  startPose: Pose,
  endPose: Pose,
): TrajectoryResult {
  const poses = interpolatePoses(startPose, endPose);
  const trajectory: number[][] = [];
  let currentAngles = [...startAngles];

  for (let i = 0; i < poses.length; i++) {
    const { position, rotation } = poses[i];
    const result = solveIK(position, rotation, currentAngles);

    // 位置誤差が 5mm 超かつ IK 失敗の場合は打ち切り
    if (!result.success && result.positionError > 5) {
      return { trajectory, failedStep: i };
    }

    trajectory.push([...result.angles]);
    currentAngles = result.angles;
  }

  return { trajectory, failedStep: null };
}
