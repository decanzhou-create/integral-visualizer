import type { PhysicsPreset } from './types';

export const PHYSICS_PRESETS: PhysicsPreset[] = [
  {
    id: 'point-charge',
    name: '点电荷 (Point Charge)',
    label: '点电荷',
    category: 'electrostatics',
    vectorField: {
      components: [
        'k*Q*x / (x^2 + y^2 + z^2)^(3/2)',
        'k*Q*y / (x^2 + y^2 + z^2)^(3/2)',
        'k*Q*z / (x^2 + y^2 + z^2)^(3/2)',
      ],
      domain: '3d',
    },
    constants: { k: 1, Q: 1 },
    description: '库仑电场: E = kQ/r² · r̂。正电荷的电场从中心向外辐射，大小随距离平方衰减。',
    defaultBounds: { xMin: -3, xMax: 3, yMin: -3, yMax: 3 },
    defaultZBounds: { zMin: -3, zMax: 3 },
  },
  {
    id: 'electric-dipole',
    name: '电偶极子 (Electric Dipole)',
    label: '电偶极子',
    category: 'electrostatics',
    vectorField: {
      components: [
        '(x-1)/((x-1)^2 + y^2 + z^2)^(3/2) - (x+1)/((x+1)^2 + y^2 + z^2)^(3/2)',
        'y/((x-1)^2 + y^2 + z^2)^(3/2) - y/((x+1)^2 + y^2 + z^2)^(3/2)',
        'z/((x-1)^2 + y^2 + z^2)^(3/2) - z/((x+1)^2 + y^2 + z^2)^(3/2)',
      ],
      domain: '3d',
    },
    description: '+Q在(1,0,0)与-Q在(-1,0,0)的叠加场。远场呈偶极子特征：E ∝ 1/r³。',
    defaultBounds: { xMin: -4, xMax: 4, yMin: -4, yMax: 4 },
    defaultZBounds: { zMin: -4, zMax: 4 },
  },
  {
    id: 'line-charge',
    name: '线电荷 (Line Charge)',
    label: '线电荷',
    category: 'electrostatics',
    vectorField: {
      components: [
        'lambda * x / (x^2 + y^2)',
        'lambda * y / (x^2 + y^2)',
        '0',
      ],
      domain: '2d',
    },
    constants: { lambda: 1 },
    description: '无限长均匀带电直线的电场 (2D截面): E = λ/(2πε₀r) · r̂，大小与距离成反比。',
    defaultBounds: { xMin: -3, xMax: 3, yMin: -3, yMax: 3 },
  },
  {
    id: 'charged-sheet',
    name: '带电平面 (Charged Sheet)',
    label: '带电平面',
    category: 'electrostatics',
    vectorField: {
      components: [
        '0',
        '0',
        'sigma * sign(z) / (2 * eps0)',
      ],
      domain: '3d',
    },
    constants: { sigma: 1, eps0: 1 },
    description: '无限大均匀带电平面的电场: E = σ/(2ε₀) ẑ。平面上方指向上，下方指向下，大小恒定！',
    defaultBounds: { xMin: -2, xMax: 2, yMin: -2, yMax: 2 },
    defaultZBounds: { zMin: -3, zMax: 3 },
  },
  {
    id: 'uniform-field',
    name: '匀强电场 (Uniform E-Field)',
    label: '匀强电场',
    category: 'electrostatics',
    vectorField: {
      components: ['E0', '0', '0'],
      domain: '3d',
    },
    constants: { E0: 1 },
    description: '匀强电场: E = E₀ x̂。大小和方向处处相同，平行板电容器内部近似匀强场。',
    defaultBounds: { xMin: -3, xMax: 3, yMin: -3, yMax: 3 },
    defaultZBounds: { zMin: -3, zMax: 3 },
  },
  {
    id: 'rotational-2d',
    name: '旋转场 (Rotational 2D)',
    label: '旋转场',
    category: 'magnetostatics',
    vectorField: {
      components: ['-y', 'x', '0'],
      domain: '2d',
    },
    description: 'F = (-y, x, 0)。经典旋转向量场，散度=0，旋度=2。类比无限长直导线周围的磁场。',
    defaultBounds: { xMin: -3, xMax: 3, yMin: -3, yMax: 3 },
  },
  {
    id: 'source-sink',
    name: '源汇场 (Source/Sink)',
    label: '源汇场',
    category: 'electrostatics',
    vectorField: {
      components: ['x', 'y', '0'],
      domain: '2d',
    },
    description: 'F = (x, y, 0)。径向发散场，散度=2，旋度=0。类比正电荷的2D电场。',
    defaultBounds: { xMin: -3, xMax: 3, yMin: -3, yMax: 3 },
  },

  // ── 旋度/散度教学预设 ──
  {
    id: 'pure-div',
    name: '纯散度场 (Pure Divergence)',
    label: '纯散度场',
    category: 'education',
    vectorField: {
      components: ['x/(x^2 + y^2 + 0.01)', 'y/(x^2 + y^2 + 0.01)', '0'],
      domain: '2d',
    },
    description: 'F = (x/r², y/r²)。散度 ≈ 2πδ(r) ≠ 0，旋度 = 0。场从原点向外发散，像水源从中心涌出。无旋转，放小风车不转。',
    defaultBounds: { xMin: -3, xMax: 3, yMin: -3, yMax: 3 },
  },
  {
    id: 'pure-curl',
    name: '纯旋度场 (Pure Curl)',
    label: '纯旋度场',
    category: 'education',
    vectorField: {
      components: ['-y/(x^2 + y^2 + 0.01)', 'x/(x^2 + y^2 + 0.01)', '0'],
      domain: '2d',
    },
    description: 'F = (-y/r², x/r²)。旋度 ≈ 2πδ(r) ≠ 0，散度 = 0。场围绕原点旋转，像漩涡一样。无源无汇，但放小风车会转。',
    defaultBounds: { xMin: -3, xMax: 3, yMin: -3, yMax: 3 },
  },
  {
    id: 'mixed-field',
    name: '混合场 (Mixed Field)',
    label: '混合场',
    category: 'education',
    vectorField: {
      components: ['x - y', 'x + y', '0'],
      domain: '2d',
    },
    description: 'F = (x-y, x+y)。散度 = 0，旋度 = 2。场同时具有旋转和剪切特性。对比纯散度场和纯旋度场理解差异。',
    defaultBounds: { xMin: -3, xMax: 3, yMin: -3, yMax: 3 },
  },
];

export function getPresetById(id: string): PhysicsPreset | undefined {
  return PHYSICS_PRESETS.find((p) => p.id === id);
}

export function getPresetsByCategory(category: PhysicsPreset['category']): PhysicsPreset[] {
  return PHYSICS_PRESETS.filter((p) => p.category === category);
}
