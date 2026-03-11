/**
 * 順運動学（Forward Kinematics）計算
 * DHパラメータから各リンクの変換行列を算出
 */

import { type Matrix4, identity, dhTransform, multiply } from './transformMatrix';
import { FD_B6_DH_PARAMS, type DHParam } from '../robot-models/fdB6';

const DEG = Math.PI / 180;

/**
 * 各リンクの累積変換行列を計算
 * @param jointAnglesDeg 各軸の角度 [deg] (6要素)
 * @param dhParams DHパラメータ配列
 * @returns 各リンク終端の変換行列配列 (7要素: ベース + 6リンク)
 */
export function computeLinkTransforms(
  jointAnglesDeg: number[],
  dhParams: DHParam[] = FD_B6_DH_PARAMS,
): Matrix4[] {
  const transforms: Matrix4[] = [identity()];

  for (let i = 0; i < dhParams.length; i++) {
    const param = dhParams[i];
    const theta = jointAnglesDeg[i] * DEG + param.thetaOffset;
    const localTransform = dhTransform(param.alpha, param.a, param.d, theta);
    const globalTransform = multiply(transforms[i], localTransform);
    transforms.push(globalTransform);
  }

  return transforms;
}

/**
 * TCP（ツール先端）の変換行列を取得
 */
export function computeTCPTransform(
  jointAnglesDeg: number[],
  dhParams: DHParam[] = FD_B6_DH_PARAMS,
): Matrix4 {
  const transforms = computeLinkTransforms(jointAnglesDeg, dhParams);
  return transforms[transforms.length - 1];
}
