/**
 * メインレイアウト: 左ペイン（ペンダント） / 右ペイン（3Dビュー）
 */

import { TeachPendant } from './components/pendant/TeachPendant';
import { RobotScene } from './components/viewer/RobotScene';

function App() {
  return (
    <div className="flex h-screen w-screen">
      {/* 左ペイン: ティーチペンダント */}
      <div className="w-72 min-w-72 flex-shrink-0">
        <TeachPendant />
      </div>

      {/* 右ペイン: 3Dビューア */}
      <div className="flex-1">
        <RobotScene />
      </div>
    </div>
  );
}

export default App;
