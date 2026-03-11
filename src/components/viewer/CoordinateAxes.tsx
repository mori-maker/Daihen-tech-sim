/**
 * XYZ座標軸表示
 */

import { Line, Text } from '@react-three/drei';

const AXIS_LENGTH = 0.3; // メートル単位

export function CoordinateAxes() {
  return (
    <group>
      {/* X軸（赤） */}
      <Line points={[[0, 0, 0], [AXIS_LENGTH, 0, 0]]} color="red" lineWidth={2} />
      <Text position={[AXIS_LENGTH + 0.05, 0, 0]} fontSize={0.05} color="red">X</Text>

      {/* Y軸（緑） */}
      <Line points={[[0, 0, 0], [0, AXIS_LENGTH, 0]]} color="green" lineWidth={2} />
      <Text position={[0, AXIS_LENGTH + 0.05, 0]} fontSize={0.05} color="green">Y</Text>

      {/* Z軸（青） */}
      <Line points={[[0, 0, 0], [0, 0, AXIS_LENGTH]]} color="blue" lineWidth={2} />
      <Text position={[0, 0, AXIS_LENGTH + 0.05]} fontSize={0.05} color="blue">Z</Text>
    </group>
  );
}
