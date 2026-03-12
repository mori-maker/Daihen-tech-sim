/**
 * 数値逆運動学（減衰最小二乗法 / Damped Least Squares）
 * 目標ポーズ（位置 + 姿勢）に対して関節角度を反復収束で求める
 *
 * 更新式: Δθ = (J^T J + λ²I)^{-1} J^T e
 * - e: 6次元誤差ベクトル [位置誤差mm × 3, 姿勢誤差rad × 3]
 * - λ: 減衰係数（特異点近傍での数値安定化）
 * - 姿勢誤差は ORI_SCALE [mm/rad] でスケール変換して位置誤差と単位を統一
 */

import { computeTCPTransform } from './forwardKinematics';
import { FD_B6_DH_PARAMS } from '../robot-models/fdB6';
import {
  extractRotation,
  rotationError,
  type Matrix3,
  type Vector3,
} from './rotationUtils';
import { getPosition } from './transformMatrix';
import { computeNumericalJacobian } from './jacobian';
import { clampJointAngle } from './jointLimits';

// 姿勢誤差のスケール係数: 1rad → 等価mm
// ロボットリーチ ~1000mm から経験的に設定
const ORI_SCALE = 200;

export interface IKResult {
  success: boolean;
  angles: number[];
  iterations: number;
  positionError: number;    // [mm]
  orientationError: number; // [rad]
}

interface IKOptions {
  maxIterations?: number;
  positionTolerance?: number;    // [mm]
  orientationTolerance?: number; // [rad]
  damping?: number;              // 減衰係数
  stepScale?: number;            // 更新ステップ幅（0~1）
}

/** ガウス消去法（部分ピボット選択）で 6×6 連立方程式 A x = b を解く */
function solve6x6(A: number[][], b: number[]): number[] | null {
  const n = 6;
  const aug = A.map((row, i) => [...row, b[i]]);

  for (let col = 0; col < n; col++) {
    // 部分ピボット選択
    let maxRow = col;
    for (let row = col + 1; row < n; row++) {
      if (Math.abs(aug[row][col]) > Math.abs(aug[maxRow][col])) maxRow = row;
    }
    [aug[col], aug[maxRow]] = [aug[maxRow], aug[col]];

    if (Math.abs(aug[col][col]) < 1e-12) return null;

    // ピボット行を正規化
    const pivot = aug[col][col];
    for (let k = col; k <= n; k++) aug[col][k] /= pivot;

    // 他の行を消去
    for (let row = 0; row < n; row++) {
      if (row === col) continue;
      const factor = aug[row][col];
      for (let k = col; k <= n; k++) {
        aug[row][k] -= factor * aug[col][k];
      }
    }
  }

  return aug.map((row) => row[n]);
}

/** 6×6 行列の積 */
function matmul66(a: number[][], b: number[][]): number[][] {
  return Array.from({ length: 6 }, (_, i) =>
    Array.from({ length: 6 }, (_, j) => {
      let sum = 0;
      for (let k = 0; k < 6; k++) sum += a[i][k] * b[k][j];
      return sum;
    }),
  );
}

/** 6×6 行列と 6次元ベクトルの積 */
function matvec6(m: number[][], v: number[]): number[] {
  return m.map((row) => row.reduce((sum, val, j) => sum + val * v[j], 0));
}

/** 6×6 行列の転置 */
function transpose6(m: number[][]): number[][] {
  return Array.from({ length: 6 }, (_, i) =>
    Array.from({ length: 6 }, (_, j) => m[j][i]),
  );
}

/** 対角成分に λ を加算（減衰） */
function addDamping(m: number[][], lambda: number): number[][] {
  return m.map((row, i) => row.map((v, j) => (i === j ? v + lambda : v)));
}

/**
 * 目標ポーズ（位置 + 姿勢）に対して IK を解く
 * @param targetPos 目標位置 [mm]
 * @param targetRot 目標回転行列（行優先 Matrix3）
 * @param initialAngles 初期関節角度 [deg]（直前の姿勢を渡すとウォームスタートになる）
 */
export function solveIK(
  targetPos: Vector3,
  targetRot: Matrix3,
  initialAngles: number[],
  options: IKOptions = {},
): IKResult {
  const {
    maxIterations = 100,
    positionTolerance = 1.0,
    orientationTolerance = 0.02,
    damping = 0.5,
    stepScale = 0.8,
  } = options;

  let angles = [...initialAngles];

  for (let iter = 0; iter < maxIterations; iter++) {
    const tcpCurrent = computeTCPTransform(angles, FD_B6_DH_PARAMS);
    const posCurrent = getPosition(tcpCurrent);
    const rotCurrent = extractRotation(tcpCurrent);

    // 誤差ベクトル（姿勢誤差を ORI_SCALE でスケール）
    const posErr: Vector3 = [
      targetPos[0] - posCurrent[0],
      targetPos[1] - posCurrent[1],
      targetPos[2] - posCurrent[2],
    ];
    const oriErr = rotationError(rotCurrent, targetRot);

    const posErrNorm = Math.sqrt(posErr[0]**2 + posErr[1]**2 + posErr[2]**2);
    const oriErrNorm = Math.sqrt(oriErr[0]**2 + oriErr[1]**2 + oriErr[2]**2);

    if (posErrNorm < positionTolerance && oriErrNorm < orientationTolerance) {
      return { success: true, angles, iterations: iter, positionError: posErrNorm, orientationError: oriErrNorm };
    }

    // スケール適用後の誤差ベクトル e (6次元、単位統一)
    const e = [
      posErr[0], posErr[1], posErr[2],
      oriErr[0] * ORI_SCALE, oriErr[1] * ORI_SCALE, oriErr[2] * ORI_SCALE,
    ];

    // ヤコビアン計算（姿勢行も ORI_SCALE でスケール）
    const J = computeNumericalJacobian(angles, FD_B6_DH_PARAMS);
    for (let col = 0; col < 6; col++) {
      J[3][col] *= ORI_SCALE;
      J[4][col] *= ORI_SCALE;
      J[5][col] *= ORI_SCALE;
    }

    // Δθ = (J^T J + λ²I)^{-1} J^T e
    const Jt = transpose6(J);
    const JtJ = matmul66(Jt, J);
    const damped = addDamping(JtJ, damping * damping);
    const Jte = matvec6(Jt, e);

    const delta = solve6x6(damped, Jte);
    if (!delta) continue;

    for (let i = 0; i < 6; i++) {
      angles[i] = clampJointAngle(i, angles[i] + stepScale * delta[i]);
    }
  }

  // 収束失敗時の最終誤差を計算して返す
  const tcpFinal = computeTCPTransform(angles, FD_B6_DH_PARAMS);
  const posFinal = getPosition(tcpFinal);
  const rotFinal = extractRotation(tcpFinal);
  const posErrFinal = Math.sqrt(
    (targetPos[0]-posFinal[0])**2 +
    (targetPos[1]-posFinal[1])**2 +
    (targetPos[2]-posFinal[2])**2,
  );
  const oriErrFinal = rotationError(rotFinal, targetRot);
  const oriErrFinalNorm = Math.sqrt(oriErrFinal[0]**2 + oriErrFinal[1]**2 + oriErrFinal[2]**2);

  return {
    success: false,
    angles,
    iterations: maxIterations,
    positionError: posErrFinal,
    orientationError: oriErrFinalNorm,
  };
}
