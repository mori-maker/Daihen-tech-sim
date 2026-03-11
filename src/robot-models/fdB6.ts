/**
 * ダイヘン FD-B6 ロボットモデル定義
 * Modified DH パラメータ（カタログ寸法図より推定）
 */

export interface JointLimit {
  min: number; // [deg]
  max: number; // [deg]
}

export interface DHParam {
  alpha: number; // alpha_{i-1} [rad]
  a: number;     // a_{i-1} [mm]
  d: number;     // d_i [mm]
  thetaOffset: number; // theta offset [rad]
}

const DEG = Math.PI / 180;

/**
 * FD-B6 DHパラメータ（Modified DH Convention）
 * リンク寸法はカタログ値に基づく推定:
 *   - ベース高さ(d1): 330mm
 *   - ショルダーオフセット(a1): 75mm
 *   - 下腕長(a2): 610mm
 *   - 上腕長(d4): 580mm
 *   - フランジ(d6): 80mm
 *   - 最大リーチ: a1 + a2 + d4 + d6 = 75 + 610 + 580 + 80 = 1345mm（手首中心1265mm）
 */
export const FD_B6_DH_PARAMS: DHParam[] = [
  // J1: 旋回（Z軸 = 鉛直）
  { alpha: 0,            a: 0,   d: 330, thetaOffset: 0 },
  // J2: 下腕（Z軸 = 水平、α=-90°でZ1⊥Z2）
  { alpha: -90 * DEG,    a: 75,  d: 0,   thetaOffset: -90 * DEG },
  // J3: 上腕（Z3 ∥ Z2、オフセット-90°で直立時に上腕が上向き）
  { alpha: 0,            a: 610, d: 0,   thetaOffset: -90 * DEG },
  // J4: 手首旋回（Z4 ⊥ Z3）
  { alpha: -90 * DEG,    a: 0,   d: 580, thetaOffset: 0 },
  // J5: 手首曲げ（Z5 ⊥ Z4）
  { alpha: 90 * DEG,     a: 0,   d: 0,   thetaOffset: 0 },
  // J6: 手首回転（Z6 ⊥ Z5）
  { alpha: -90 * DEG,    a: 0,   d: 80,  thetaOffset: 0 },
];

/** 各軸の可動範囲 */
export const FD_B6_JOINT_LIMITS: JointLimit[] = [
  { min: -170, max: 170 },   // J1
  { min: -155, max: 90 },    // J2
  { min: -170, max: 245 },   // J3
  { min: -155, max: 155 },   // J4
  { min: -45,  max: 225 },   // J5
  { min: -205, max: 205 },   // J6
];

/** 各リンクの3D描画用寸法 [mm] */
export const FD_B6_LINK_DIMENSIONS = {
  base: { height: 330, radius: 120 },
  shoulder: { offset: 75 },
  lowerArm: { length: 610, width: 80 },
  upperArm: { length: 580, width: 60 },
  wrist1: { length: 80, radius: 40 },
  wrist2: { length: 80, radius: 30 },
  flange: { length: 80, radius: 25 },
};

/** 最大リーチ [mm]（J1軸中心からの水平距離、a1+a2+d4+d6） */
export const FD_B6_MAX_REACH = 1345;
