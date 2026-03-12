/**
 * 数値ヤコビアン計算
 * 各関節を微小変化させたときの TCP 位置・姿勢変化から 6×6 ヤコビアンを算出
 *
 * 上3行: 位置ヤコビアン [mm/deg]
 * 下3行: 姿勢ヤコビアン（回転誤差） [rad/deg]
 */

import { computeTCPTransform } from './forwardKinematics';
import { type DHParam } from '../robot-models/fdB6';
import { extractRotation, rotationError } from './rotationUtils';
import { getPosition } from './transformMatrix';

// 数値微分の微小角度 [deg]
const EPSILON_DEG = 0.01;

/**
 * 6×6 数値ヤコビアン行列を計算
 * @returns 行優先 6×6 行列 J[row][col]
 */
export function computeNumericalJacobian(
  jointAnglesDeg: number[],
  dhParams: DHParam[],
): number[][] {
  const J: number[][] = Array.from({ length: 6 }, () => new Array(6).fill(0));

  // 現在の TCP ポーズ
  const tcpCurrent = computeTCPTransform(jointAnglesDeg, dhParams);
  const posCurrent = getPosition(tcpCurrent);
  const rotCurrent = extractRotation(tcpCurrent);

  for (let i = 0; i < 6; i++) {
    const perturbed = [...jointAnglesDeg];
    perturbed[i] += EPSILON_DEG;

    const tcpPerturbed = computeTCPTransform(perturbed, dhParams);
    const posPerturbed = getPosition(tcpPerturbed);
    const rotPerturbed = extractRotation(tcpPerturbed);

    // 位置ヤコビアン列 i
    J[0][i] = (posPerturbed[0] - posCurrent[0]) / EPSILON_DEG;
    J[1][i] = (posPerturbed[1] - posCurrent[1]) / EPSILON_DEG;
    J[2][i] = (posPerturbed[2] - posCurrent[2]) / EPSILON_DEG;

    // 姿勢ヤコビアン列 i（微小回転誤差ベクトル）
    const oriErr = rotationError(rotCurrent, rotPerturbed);
    J[3][i] = oriErr[0] / EPSILON_DEG;
    J[4][i] = oriErr[1] / EPSILON_DEG;
    J[5][i] = oriErr[2] / EPSILON_DEG;
  }

  return J;
}
