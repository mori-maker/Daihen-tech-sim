/**
 * 6軸ロボットアームの3D描画
 * FK結果の変換行列を使って各リンクを配置
 *
 * DH座標系（Z-up）→ Three.js座標系（Y-up）の変換:
 *   Three.js (x, y, z) = DH (x, z, -y)
 *   ルートgroupに rotation={[-π/2, 0, 0]} を適用して実現
 */

import { useMemo } from 'react';
import { useRobotStore } from '../../stores/robotStore';
import { computeLinkTransforms } from '../../kinematics/forwardKinematics';
import * as THREE from 'three';

// リンクの色定義
const COLORS = {
  base: '#4a5568',
  shoulder: '#e8a030',
  lowerArm: '#e8a030',
  upperArm: '#e8a030',
  wrist: '#3a86a0',
  flange: '#808080',
  tcp: '#ff4444',
};

// mm→m変換係数
const S = 0.001;

export function RobotArm() {
  const jointAngles = useRobotStore((s) => s.jointAngles);

  // FK計算: 各リンクのグローバル変換行列
  const transforms = useMemo(
    () => computeLinkTransforms(jointAngles),
    [jointAngles],
  );

  // 各リンクの位置を抽出（mm→m変換済み）
  const positions = useMemo(() => {
    return transforms.map((t) => {
      return new THREE.Vector3(t[12] * S, t[13] * S, t[14] * S);
    });
  }, [transforms]);

  return (
    // DH座標系（Z-up）→ Three.js（Y-up）への変換
    <group rotation={[-Math.PI / 2, 0, 0]}>
      {/* ベース台座: 原点 → J1位置 */}
      <BaseCylinder
        start={new THREE.Vector3(0, 0, 0)}
        end={positions[0]}
        radius={0.12}
        color={COLORS.base}
      />

      {/* J1 → J2: ショルダー部 */}
      <JointSphere position={positions[1]} radius={0.08} color={COLORS.shoulder} />
      <ArmLink start={positions[0]} end={positions[1]} radius={0.05} color={COLORS.shoulder} />

      {/* J2 → J3: 下腕 */}
      <JointSphere position={positions[2]} radius={0.06} color={COLORS.lowerArm} />
      <ArmLink start={positions[1]} end={positions[2]} radius={0.05} color={COLORS.lowerArm} />

      {/* J3 → J4: 上腕 */}
      <JointSphere position={positions[3]} radius={0.05} color={COLORS.upperArm} />
      <ArmLink start={positions[2]} end={positions[3]} radius={0.04} color={COLORS.upperArm} />

      {/* J4 → J5 */}
      <JointSphere position={positions[4]} radius={0.04} color={COLORS.wrist} />
      <ArmLink start={positions[3]} end={positions[4]} radius={0.035} color={COLORS.wrist} />

      {/* J5 → J6 */}
      <JointSphere position={positions[5]} radius={0.035} color={COLORS.wrist} />
      <ArmLink start={positions[4]} end={positions[5]} radius={0.03} color={COLORS.wrist} />

      {/* J6 → TCP */}
      <ArmLink start={positions[5]} end={positions[6]} radius={0.02} color={COLORS.flange} />
      <JointSphere position={positions[6]} radius={0.02} color={COLORS.tcp} />
    </group>
  );
}

/** ベース台座（円柱） */
function BaseCylinder({
  start,
  end,
  radius,
  color,
}: {
  start: THREE.Vector3;
  end: THREE.Vector3;
  radius: number;
  color: string;
}) {
  const { position, quaternion, length } = useMemo(() => {
    const mid = new THREE.Vector3().addVectors(start, end).multiplyScalar(0.5);
    const dir = new THREE.Vector3().subVectors(end, start);
    const len = dir.length();
    const quat = new THREE.Quaternion();
    if (len > 0.001) {
      quat.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    }
    return { position: mid, quaternion: quat, length: len };
  }, [start, end]);

  if (length < 0.001) return null;

  return (
    <mesh position={position} quaternion={quaternion}>
      <cylinderGeometry args={[radius * 0.9, radius * 1.1, length, 32]} />
      <meshStandardMaterial color={color} metalness={0.6} roughness={0.3} />
    </mesh>
  );
}

/** 関節球 */
function JointSphere({
  position,
  radius,
  color,
}: {
  position: THREE.Vector3;
  radius: number;
  color: string;
}) {
  return (
    <mesh position={position}>
      <sphereGeometry args={[radius, 16, 16]} />
      <meshStandardMaterial color={color} metalness={0.5} roughness={0.4} />
    </mesh>
  );
}

/** 2点間を結ぶ円柱（リンク） */
function ArmLink({
  start,
  end,
  color,
  radius,
}: {
  start: THREE.Vector3;
  end: THREE.Vector3;
  color: string;
  radius: number;
}) {
  const { position, quaternion, length } = useMemo(() => {
    const mid = new THREE.Vector3().addVectors(start, end).multiplyScalar(0.5);
    const dir = new THREE.Vector3().subVectors(end, start);
    const len = dir.length();

    const quat = new THREE.Quaternion();
    if (len > 0.001) {
      const up = new THREE.Vector3(0, 1, 0);
      quat.setFromUnitVectors(up, dir.normalize());
    }

    return { position: mid, quaternion: quat, length: len };
  }, [start, end]);

  if (length < 0.001) return null;

  return (
    <mesh position={position} quaternion={quaternion}>
      <cylinderGeometry args={[radius, radius, length, 16]} />
      <meshStandardMaterial color={color} metalness={0.5} roughness={0.4} />
    </mesh>
  );
}
