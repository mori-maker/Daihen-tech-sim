/**
 * 順運動学の単体テスト
 */

import { describe, it, expect } from 'vitest';
import { computeTCPTransform, computeLinkTransforms } from '../../src/kinematics/forwardKinematics';
import { getPosition } from '../../src/kinematics/transformMatrix';
import { FD_B6_MAX_REACH } from '../../src/robot-models/fdB6';
import { clampJointAngle, isWithinLimits } from '../../src/kinematics/jointLimits';

describe('順運動学（FK）', () => {
  it('原点姿勢でTCPが鉛直上方にある', () => {
    const homeAngles = [0, 0, 0, 0, 0, 0];
    const transform = computeTCPTransform(homeAngles);
    const [x, y, z] = getPosition(transform);

    // 原点姿勢ではアームは直立 → Xはショルダーオフセット分、Yはほぼ0、Zは正
    expect(Math.abs(x)).toBeLessThan(100); // ショルダーオフセット程度
    expect(Math.abs(y)).toBeLessThan(1);   // Y方向はほぼ0
    expect(z).toBeGreaterThan(500);         // 少なくとも500mm以上の高さ
  });

  it('各リンク変換行列が正しい数（ベース+6リンク=7）返る', () => {
    const transforms = computeLinkTransforms([0, 0, 0, 0, 0, 0]);
    expect(transforms).toHaveLength(7);
  });

  it('J1のみ回転させるとTCPがXY平面で回転する', () => {
    const home = computeTCPTransform([0, 0, 0, 0, 0, 0]);
    const rotated = computeTCPTransform([90, 0, 0, 0, 0, 0]);

    const [hx, hy, hz] = getPosition(home);
    const [rx, ry, rz] = getPosition(rotated);

    // J1を90°回転: XY平面で回転するので角度が変わる
    const homeAngle = Math.atan2(hy, hx);
    const rotatedAngle = Math.atan2(ry, rx);
    const angleDiff = Math.abs(rotatedAngle - homeAngle);
    expect(angleDiff).toBeCloseTo(Math.PI / 2, 1);

    // Z座標（高さ）は変わらない
    expect(rz).toBeCloseTo(hz, 0);
  });

  it('J2を回転させると下腕が前後に動く', () => {
    const home = computeTCPTransform([0, 0, 0, 0, 0, 0]);
    const tilted = computeTCPTransform([0, 30, 0, 0, 0, 0]);

    const [, , hz] = getPosition(home);
    const [tx, , tz] = getPosition(tilted);

    // J2を回転 → TCPは前方に傾き、高さが変わる
    expect(Math.abs(tx)).toBeGreaterThan(10); // X方向に移動
    expect(tz).not.toBeCloseTo(hz, 0);        // 高さが変化
  });

  it('J5を回転させると手首が曲がる', () => {
    const home = computeTCPTransform([0, 0, 0, 0, 0, 0]);
    const bent = computeTCPTransform([0, 0, 0, 0, 45, 0]);

    const [hx, hy, hz] = getPosition(home);
    const [bx, by, bz] = getPosition(bent);

    // TCP位置が変化することを確認
    const dist = Math.sqrt(
      (bx - hx) ** 2 + (by - hy) ** 2 + (bz - hz) ** 2,
    );
    expect(dist).toBeGreaterThan(5); // 少なくとも5mm以上の変位
  });

  it('全軸のFK計算でNaNが発生しない', () => {
    const testCases = [
      [0, 0, 0, 0, 0, 0],
      [45, -30, 60, 0, 90, 0],
      [-90, 45, -45, 90, -30, 180],
      [170, -155, 245, 155, 225, 205],
    ];

    for (const angles of testCases) {
      const transform = computeTCPTransform(angles);
      const pos = getPosition(transform);
      expect(pos[0]).not.toBeNaN();
      expect(pos[1]).not.toBeNaN();
      expect(pos[2]).not.toBeNaN();
    }
  });

  it('TCPの水平リーチがMAX_REACH以内', () => {
    // 腕を水平に伸ばした時のリーチを確認（J2=90°で水平）
    const horizontalAngles = [0, 90, 0, 0, 0, 0];
    const transform = computeTCPTransform(horizontalAngles);
    const [x, y] = getPosition(transform);

    const horizontalReach = Math.sqrt(x * x + y * y);
    expect(horizontalReach).toBeLessThanOrEqual(FD_B6_MAX_REACH + 100);
    expect(horizontalReach).toBeGreaterThan(100);
  });
});

describe('関節角度制限', () => {
  it('可動範囲内の角度はそのまま返る', () => {
    expect(clampJointAngle(0, 100)).toBe(100);
    expect(clampJointAngle(1, -100)).toBe(-100);
  });

  it('可動範囲外の角度はクランプされる', () => {
    expect(clampJointAngle(0, 200)).toBe(170);
    expect(clampJointAngle(0, -200)).toBe(-170);
    expect(clampJointAngle(1, 100)).toBe(90);
  });

  it('isWithinLimitsが正しく判定する', () => {
    expect(isWithinLimits(0, 0)).toBe(true);
    expect(isWithinLimits(0, 170)).toBe(true);
    expect(isWithinLimits(0, 171)).toBe(false);
    expect(isWithinLimits(1, -155)).toBe(true);
    expect(isWithinLimits(1, -156)).toBe(false);
  });
});

describe('変換行列', () => {
  it('ベース変換行列は単位行列', () => {
    const transforms = computeLinkTransforms([0, 0, 0, 0, 0, 0]);
    const base = transforms[0];

    expect(base[0]).toBeCloseTo(1);
    expect(base[5]).toBeCloseTo(1);
    expect(base[10]).toBeCloseTo(1);
    expect(base[15]).toBeCloseTo(1);
  });
});
