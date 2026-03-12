/**
 * 回転行列ユーティリティ
 * Matrix4からの3x3回転行列抽出、クォータニオン変換、RPY変換、SLERP など
 */

import { type Matrix4 } from './transformMatrix';

// 3x3行列: 行優先フラット配列 [r00, r01, r02, r10, r11, r12, r20, r21, r22]
export type Matrix3 = [
  number, number, number,
  number, number, number,
  number, number, number,
];

// クォータニオン [x, y, z, w]
export type Quaternion = [number, number, number, number];

export type Vector3 = [number, number, number];

/**
 * 列優先 Matrix4 から行優先 Matrix3（回転部分）を抽出
 * 列優先4×4: 列0=[m0,m1,m2,m3], 列1=[m4,m5,m6,m7], 列2=[m8,m9,m10,m11]
 */
export function extractRotation(m: Matrix4): Matrix3 {
  return [
    m[0], m[4], m[8],
    m[1], m[5], m[9],
    m[2], m[6], m[10],
  ];
}

/** 行優先 Matrix3 の積 */
export function matmul3(a: Matrix3, b: Matrix3): Matrix3 {
  return [
    a[0]*b[0] + a[1]*b[3] + a[2]*b[6],
    a[0]*b[1] + a[1]*b[4] + a[2]*b[7],
    a[0]*b[2] + a[1]*b[5] + a[2]*b[8],
    a[3]*b[0] + a[4]*b[3] + a[5]*b[6],
    a[3]*b[1] + a[4]*b[4] + a[5]*b[7],
    a[3]*b[2] + a[4]*b[5] + a[5]*b[8],
    a[6]*b[0] + a[7]*b[3] + a[8]*b[6],
    a[6]*b[1] + a[7]*b[4] + a[8]*b[7],
    a[6]*b[2] + a[7]*b[5] + a[8]*b[8],
  ];
}

/** 回転行列をクォータニオン [x, y, z, w] に変換 */
export function rotationToQuaternion(r: Matrix3): Quaternion {
  const [r00, r01, r02, r10, r11, r12, r20, r21, r22] = r;
  const trace = r00 + r11 + r22;

  if (trace > 0) {
    const s = 0.5 / Math.sqrt(trace + 1.0);
    return [(r21 - r12) * s, (r02 - r20) * s, (r10 - r01) * s, 0.25 / s];
  } else if (r00 > r11 && r00 > r22) {
    const s = 2.0 * Math.sqrt(1.0 + r00 - r11 - r22);
    return [0.25 * s, (r01 + r10) / s, (r02 + r20) / s, (r21 - r12) / s];
  } else if (r11 > r22) {
    const s = 2.0 * Math.sqrt(1.0 + r11 - r00 - r22);
    return [(r01 + r10) / s, 0.25 * s, (r12 + r21) / s, (r02 - r20) / s];
  } else {
    const s = 2.0 * Math.sqrt(1.0 + r22 - r00 - r11);
    return [(r02 + r20) / s, (r12 + r21) / s, 0.25 * s, (r10 - r01) / s];
  }
}

/** クォータニオン [x, y, z, w] を回転行列に変換 */
export function quaternionToRotation(q: Quaternion): Matrix3 {
  const [x, y, z, w] = q;
  const x2 = x*x, y2 = y*y, z2 = z*z;
  const xy = x*y, xz = x*z, yz = y*z;
  const wx = w*x, wy = w*y, wz = w*z;

  return [
    1 - 2*(y2+z2), 2*(xy-wz),     2*(xz+wy),
    2*(xy+wz),     1 - 2*(x2+z2), 2*(yz-wx),
    2*(xz-wy),     2*(yz+wx),     1 - 2*(x2+y2),
  ];
}

/** 球面線形補完（SLERP）: t=0→q1, t=1→q2 */
export function slerpQuaternion(q1: Quaternion, q2: Quaternion, t: number): Quaternion {
  let [x1, y1, z1, w1] = q1;
  let [x2, y2, z2, w2] = q2;

  let dot = x1*x2 + y1*y2 + z1*z2 + w1*w2;

  // 最短経路を確保
  if (dot < 0) {
    x2 = -x2; y2 = -y2; z2 = -z2; w2 = -w2;
    dot = -dot;
  }

  if (dot > 0.9995) {
    // 角度が小さい場合は線形補完して正規化
    const x = x1 + t*(x2-x1);
    const y = y1 + t*(y2-y1);
    const z = z1 + t*(z2-z1);
    const w = w1 + t*(w2-w1);
    const len = Math.sqrt(x*x + y*y + z*z + w*w);
    return [x/len, y/len, z/len, w/len];
  }

  const omega = Math.acos(dot);
  const sinOmega = Math.sin(omega);
  const s1 = Math.sin((1-t)*omega) / sinOmega;
  const s2 = Math.sin(t*omega) / sinOmega;

  return [s1*x1+s2*x2, s1*y1+s2*y2, s1*z1+s2*z2, s1*w1+s2*w2];
}

/**
 * 2つの回転行列間の角速度誤差ベクトルを計算
 * R_err = R_target * R_current^T の反対称部分から軸×角を抽出
 */
export function rotationError(rCurrent: Matrix3, rTarget: Matrix3): Vector3 {
  // R_current^T (転置)
  const rcT: Matrix3 = [
    rCurrent[0], rCurrent[3], rCurrent[6],
    rCurrent[1], rCurrent[4], rCurrent[7],
    rCurrent[2], rCurrent[5], rCurrent[8],
  ];

  // R_err = R_target * R_current^T
  const re = matmul3(rTarget, rcT);

  // 反対称成分から軸×角ベクトルを抽出
  return [
    (re[7] - re[5]) / 2,
    (re[2] - re[6]) / 2,
    (re[3] - re[1]) / 2,
  ];
}

/**
 * 回転行列から ZYX オイラー角（roll, pitch, yaw）を抽出 [rad]
 * R = Rz(yaw) * Ry(pitch) * Rx(roll)
 */
export function rotationToRPY(r: Matrix3): Vector3 {
  const pitch = Math.atan2(-r[6], Math.sqrt(r[7]*r[7] + r[8]*r[8]));
  const roll = Math.atan2(r[7], r[8]);
  const yaw = Math.atan2(r[3], r[0]);
  return [roll, pitch, yaw];
}

/**
 * ZYX オイラー角（roll, pitch, yaw）[rad] から回転行列を生成
 * R = Rz(yaw) * Ry(pitch) * Rx(roll)
 */
export function rpyToRotation(roll: number, pitch: number, yaw: number): Matrix3 {
  const cr = Math.cos(roll),  sr = Math.sin(roll);
  const cp = Math.cos(pitch), sp = Math.sin(pitch);
  const cy = Math.cos(yaw),   sy = Math.sin(yaw);

  return [
    cy*cp,  cy*sp*sr - sy*cr,  cy*sp*cr + sy*sr,
    sy*cp,  sy*sp*sr + cy*cr,  sy*sp*cr - cy*sr,
    -sp,    cp*sr,             cp*cr,
  ];
}
