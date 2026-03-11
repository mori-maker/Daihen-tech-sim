# ダイヘン溶接ロボット ティーチング教育アプリ

ダイヘン FD-B6 溶接ロボットのティーチング操作を、初学者が実機なしで体験・学習できるWebアプリ。
ティーチペンダントのUI再現と3Dロボットシミュレーションにより、安全に基本操作を習得できる。

## 技術スタック

| カテゴリ | 技術 |
|---------|------|
| フレームワーク | React 19 + TypeScript |
| 3D描画 | Three.js + React Three Fiber + Drei |
| 状態管理 | Zustand |
| ビルド | Vite |
| スタイリング | Tailwind CSS 4 (`@tailwindcss/vite`) |
| テスト | Vitest |

## コマンド

```bash
npm run dev        # 開発サーバー起動
npm run build      # プロダクションビルド (tsc + vite build)
npm run test       # テスト実行 (vitest run)
npm run test:watch # テスト監視モード
npm run lint       # ESLint
```

## プロジェクト構造

```
src/
├── App.tsx                          # メインレイアウト（左:ペンダント / 右:3Dビュー）
├── main.tsx                         # エントリポイント
├── index.css                        # Tailwind CSS インポート + グローバルスタイル
├── stores/
│   ├── robotStore.ts                # ロボット状態（関節角度、サーボ、速度、デッドマン）
│   └── programStore.ts              # ティーチプログラム（Phase 2 用プレースホルダー）
├── components/
│   ├── pendant/                     # ティーチペンダントUI
│   │   ├── TeachPendant.tsx         # ペンダント全体 + デッドマンスイッチ(Space)管理
│   │   ├── DisplayPanel.tsx         # LCD表示（各軸角度J1-J6、TCP位置XYZ）
│   │   ├── JogButtons.tsx           # ジョグ送りボタン（12個、rAFループで連続更新）
│   │   ├── SpeedControl.tsx         # 速度モード（高速/低速/寸動）+ スライダー
│   │   └── ModeSwitch.tsx           # サーボON/OFF、原点復帰
│   └── viewer/                      # 3Dビューア
│       ├── RobotScene.tsx           # Canvas + 照明 + OrbitControls
│       ├── RobotArm.tsx             # 6軸アーム描画（FK位置抽出 → 球+円柱で描画）
│       ├── WorkTable.tsx            # 床面グリッド
│       └── CoordinateAxes.tsx       # XYZ軸表示
├── kinematics/
│   ├── forwardKinematics.ts         # 順運動学（FK）: DHパラメータ → 各リンク変換行列
│   ├── transformMatrix.ts           # 4x4同次変換行列（列優先、DH変換、乗算、位置抽出）
│   └── jointLimits.ts               # 可動範囲クランプ・判定
└── robot-models/
    └── fdB6.ts                      # FD-B6: DHパラメータ、リンク寸法、可動範囲定義

tests/
└── kinematics/
    └── forwardKinematics.test.ts    # FK・行列演算・関節制限の単体テスト（11テスト）
```

## ロボットモデル（FD-B6）

### DHパラメータ（Modified DH Convention、`fdB6.ts`）

| 軸 | alpha [rad] | a [mm] | d [mm] | theta offset | 可動範囲 [deg] |
|----|------------|--------|--------|-------------|----------------|
| J1 旋回 | 0 | 0 | 330 | 0 | ±170 |
| J2 下腕 | -π/2 | 75 | 0 | -π/2 | -155 ~ +90 |
| J3 上腕 | 0 | 610 | 0 | -π/2 | -170 ~ +245 |
| J4 手首旋回 | -π/2 | 0 | 580 | 0 | ±155 |
| J5 手首曲げ | +π/2 | 0 | 0 | 0 | -45 ~ +225 |
| J6 手首回転 | -π/2 | 0 | 80 | 0 | ±205 |

- 最大リーチ: 1,345mm（a1+a2+d4+d6 = 75+610+580+80）
- DHパラメータはカタログ寸法図からの推定値
- Home姿勢（全軸0°）でアームは直立（TCP高さ: 330+610+580+80 = 1,600mm）

### リンク寸法（3D描画用）
- ベース: 高さ330mm, 半径120mm
- ショルダーオフセット: 75mm
- 下腕: 長さ610mm, 幅80mm
- 上腕: 長さ580mm, 幅60mm
- 手首: 長さ80mm
- フランジ: 長さ80mm

## アーキテクチャ要点

### 座標系変換
- DH座標系はZ-up、Three.jsはY-up
- `RobotArm.tsx` のルートgroupに `rotation={[-π/2, 0, 0]}` を適用して変換
- FK計算結果（mm）→ Three.js座標（m）は `* 0.001` でスケール変換

### DH変換行列（`transformMatrix.ts`）
- Modified DH Convention: `T = Rot_x(α) · Trans_x(a) · Rot_z(θ) · Trans_z(d)`
- 列優先（column-major）フラット配列で表現
- 行列要素の配置（注意: `st*ca`, `st*sa` 等の項を正確に）:
  ```
  Col0: [cθ,     sθ·cα,  sθ·sα,  0]
  Col1: [-sθ,    cθ·cα,  cθ·sα,  0]
  Col2: [0,      -sα,    cα,     0]
  Col3: [a,      -d·sα,  d·cα,   1]
  ```

### ジョグ操作フロー
1. サーボON + デッドマン（Spaceキー長押し）でジョグ有効化
2. ±ボタンmousedown → `requestAnimationFrame`ループで角度を増分更新
3. `robotStore.jogJoint()` → `clampJointAngle()` で可動範囲制約
4. Zustand状態変更 → React再レンダー → FK計算 → 3D描画更新
5. mouseup / mouseleave → ループ停止

### 3D描画（`RobotArm.tsx`）
- FK結果から各リンクの位置（Vector3）を抽出
- 関節=球体（JointSphere）、リンク=2点間の円柱（ArmLink）で描画
- ベース台座はBaseCylinderコンポーネント

### 状態管理（Zustand）
- `robotStore`: jointAngles[6], servoOn, speedMode, speedPercent, deadmanPressed
- `programStore`: Phase 2用（TeachPoint の追加・削除）

## 過去の不具合と対処

### DH変換行列の数式誤り（修正済み）
- 列0が `[ct, st, 0, 0]` となっていた → 正しくは `[ct, st*ca, st*sa, 0]`
- α≠0の軸（J2,J4,J5,J6）で回転が正しく伝播しなかった

### J3のθオフセット符号誤り（修正済み）
- `+π/2` → `-π/2` に修正
- 旧値だと上腕(d4)が下向きになり、Home姿勢でTCP高さが280mmになっていた

### 座標系変換の欠如（修正済み）
- DH座標系（Z-up）をThree.js（Y-up）に変換する処理がなかった
- ルートgroupに `rotation={[-π/2, 0, 0]}` を適用して解決

## 実装状況

### Phase 1: MVP ✅ 完了
- 運動学エンジン（FK、変換行列、関節制限）
- 3Dロボットビューア（簡易ジオメトリ、OrbitControls）
- ティーチペンダントUI（ジョグ操作、速度制御、デッドマンスイッチ）
- 単体テスト（11テスト通過）

### Phase 2: プログラミング機能（未着手）
- 位置登録（ポイント記録・一覧表示）
- プログラム編集（MOVJ/MOVL命令）
- ステップ実行・連続実行（アニメーション付き）
- 直交座標表示

### Phase 3: 教育機能強化（未着手）
- 逆運動学（直交座標ジョグ）
- FD-V6S 7軸対応
- 溶接シミュレーション（ARCON/ARCOF）
- チュートリアルモード
