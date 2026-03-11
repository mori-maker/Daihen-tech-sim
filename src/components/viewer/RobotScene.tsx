/**
 * 3Dシーン: Canvas、照明、カメラコントロール
 */

import { Canvas } from '@react-three/fiber';
import { OrbitControls, Environment } from '@react-three/drei';
import { RobotArm } from './RobotArm';
import { WorkTable } from './WorkTable';
import { CoordinateAxes } from './CoordinateAxes';

export function RobotScene() {
  return (
    <div className="w-full h-full">
      <Canvas
        camera={{ position: [1.5, 1.2, 1.5], fov: 50, near: 0.01, far: 100 }}
        shadows
      >
        {/* 照明 */}
        <ambientLight intensity={0.4} />
        <directionalLight
          position={[3, 5, 3]}
          intensity={1.0}
          castShadow
          shadow-mapSize-width={1024}
          shadow-mapSize-height={1024}
        />
        <pointLight position={[-2, 3, -2]} intensity={0.3} />

        {/* 環境マップ */}
        <Environment preset="warehouse" />

        {/* ロボットアーム */}
        <RobotArm />

        {/* 床面 */}
        <WorkTable />

        {/* 座標軸 */}
        <CoordinateAxes />

        {/* カメラ操作 */}
        <OrbitControls
          target={[0, 0.5, 0]}
          maxPolarAngle={Math.PI * 0.85}
          minDistance={0.5}
          maxDistance={5}
        />
      </Canvas>
    </div>
  );
}
