/**
 * 関節角度の可動範囲制約
 */

import { FD_B6_JOINT_LIMITS, type JointLimit } from '../robot-models/fdB6';

/** 角度を可動範囲内にクランプする */
export function clampJointAngle(
  jointIndex: number,
  angleDeg: number,
  limits: JointLimit[] = FD_B6_JOINT_LIMITS,
): number {
  const limit = limits[jointIndex];
  if (!limit) return angleDeg;
  return Math.max(limit.min, Math.min(limit.max, angleDeg));
}

/** 角度が可動範囲内か判定 */
export function isWithinLimits(
  jointIndex: number,
  angleDeg: number,
  limits: JointLimit[] = FD_B6_JOINT_LIMITS,
): boolean {
  const limit = limits[jointIndex];
  if (!limit) return true;
  return angleDeg >= limit.min && angleDeg <= limit.max;
}
