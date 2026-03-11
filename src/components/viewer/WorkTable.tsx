/**
 * 床面・ワークテーブル
 */

import { Grid } from '@react-three/drei';

export function WorkTable() {
  return (
    <group>
      {/* 床面グリッド */}
      <Grid
        args={[4, 4]}
        cellSize={0.1}
        cellThickness={0.5}
        cellColor="#404060"
        sectionSize={0.5}
        sectionThickness={1}
        sectionColor="#606090"
        fadeDistance={5}
        position={[0, 0, 0]}
      />

      {/* 床面 */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.002, 0]} receiveShadow>
        <planeGeometry args={[4, 4]} />
        <meshStandardMaterial color="#2a2a40" transparent opacity={0.8} />
      </mesh>
    </group>
  );
}
