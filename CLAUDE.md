# integral-visualizer

微积分 + 电磁学 3D 交互可视化工具（Next.js 14 + React Three Fiber）

## 技术栈

- **框架**: Next.js 14 (App Router), React 18, TypeScript 5 (strict)
- **3D**: React Three Fiber 8 + Drei 9 + Three.js 0.184
- **状态管理**: Zustand 5 (localStorage 持久化)
- **数学引擎**: mathjs 15 (浏览器端表达式求值)
- **AI**: @anthropic-ai/sdk (Claude Sonnet 4.6 数学辅导 + Haiku 自然语言解析)
- **公式渲染**: KaTeX via react-markdown + remark-math + rehype-katex
- **样式**: Tailwind CSS 3.4
- **测试**: Vitest + Testing Library

## 项目结构

```
app/              # Next.js App Router
  page.tsx        # 主页面 (SPA, Client Component)
  layout.tsx      # 根布局 (字体/元信息)
  api/
    chat/route.ts # AI 数学辅导 SSE 流式聊天
    parse/route.ts# AI 自然语言解析
components/
  canvas/         # Three.js 3D 场景组件 (29 个)
    modes/        # 四种模式容器
  layout/         # 面板布局
  ui/             # 输入控件
lib/              # 纯逻辑模块 (无 React)
  types.ts        # 所有 TypeScript 类型定义
  store.ts        # Zustand 全局状态
  evaluate.ts     # 函数求值/曲面采样
  vector-eval.ts  # 向量场/散度/旋度/流线
  path-eval.ts    # 路径/曲线积分
  surface-eval.ts # 参数曲面/通量积分
  polar-utils.ts  # 柱坐标工具函数
  spherical-utils.ts # 球坐标工具函数
  cartesian-triple-utils.ts # 三重积分工具函数
  special-points.ts # 极值/鞍点/间断点检测
  physics-presets.ts # 电磁学预设 (11 个)
  colors.ts       # 色盲友好配色方案 (4 套)
__tests__/        # Vitest 测试
scripts/          # 工具脚本
```

## 四种可视化模式

| 模式 | 组件 | 说明 |
|------|------|------|
| Integral | IntegralMode | 定积分/二重/三重积分 (黎曼和) |
| VectorField | VectorFieldMode | 向量场/散度/旋度/流线/等势面 |
| LineIntegral | LineIntegralMode | 曲线积分 (功/通量) |
| SurfaceIntegral | SurfaceIntegralMode | 曲面积分 (通量/参数曲面) |

## 坐标系约定 (关键)

**Math (x, y, z) → Three.js (x, z_value, y_domain)**

- math x → Three.js x (水平)
- math y → Three.js z (水平纵深)
- math z → Three.js y (垂直向上)

向量映射同理: `math(Fx, Fy, Fz)` → `Three.js(Fx, Fz, Fy)`

二维场: math(x,y) → Three.js XZ 平面 (y=0)

转换函数见 `path-eval.ts:pathToThree()`, `surface-eval.ts:surfaceToThree()`

## 关键模式

- 开发服务器端口: 3001
- 状态持久化: localStorage key `integral-visualizer-storage`
- AI API key: `.env.local` 中的 `ANTHROPIC_API_KEY`
- 特殊点检测: 31x31 网格 + Hessian 矩阵
- 配色方案: default / protanopia / deuteranopia / tritanopia
