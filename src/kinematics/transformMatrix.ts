/**
 * 4x4同次変換行列ユーティリティ
 * 行列はフラットな16要素配列（列優先: column-major）で表現
 */

export type Matrix4 = number[];

/** 4x4単位行列を生成 */
export function identity(): Matrix4 {
  return [
    1, 0, 0, 0,
    0, 1, 0, 0,
    0, 0, 1, 0,
    0, 0, 0, 1,
  ];
}

/**
 * Modified DH Convention に基づく変換行列を生成
 * T = Rot_x(alpha_{i-1}) * Trans_x(a_{i-1}) * Rot_z(theta_i) * Trans_z(d_i)
 */
export function dhTransform(
  alpha: number, // alpha_{i-1} [rad]
  a: number,     // a_{i-1} [mm]
  d: number,     // d_i [mm]
  theta: number, // theta_i [rad]
): Matrix4 {
  const ca = Math.cos(alpha);
  const sa = Math.sin(alpha);
  const ct = Math.cos(theta);
  const st = Math.sin(theta);

  // 列優先（column-major）
  // Modified DH: T = Rot_x(α) · Trans_x(a) · Rot_z(θ) · Trans_z(d)
  // Row-major form:
  //   [cθ,      -sθ,       0,     a     ]
  //   [sθ·cα,   cθ·cα,   -sα,  -d·sα   ]
  //   [sθ·sα,   cθ·sα,    cα,   d·cα   ]
  //   [0,        0,        0,     1     ]
  return [
    ct,       st * ca,  st * sa,  0,
    -st,      ct * ca,  ct * sa,  0,
    0,        -sa,      ca,       0,
    a,        -d * sa,  d * ca,   1,
  ];
}

/** 4x4行列の乗算 (A * B)、列優先 */
export function multiply(a: Matrix4, b: Matrix4): Matrix4 {
  const result = new Array(16).fill(0);
  for (let col = 0; col < 4; col++) {
    for (let row = 0; row < 4; row++) {
      let sum = 0;
      for (let k = 0; k < 4; k++) {
        sum += a[k * 4 + row] * b[col * 4 + k];
      }
      result[col * 4 + row] = sum;
    }
  }
  return result;
}

/** 変換行列から位置ベクトル [x, y, z] を抽出 (mm) */
export function getPosition(m: Matrix4): [number, number, number] {
  return [m[12], m[13], m[14]];
}
