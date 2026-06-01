---
name: math-scene
description: 生成新的数学可视化场景代码骨架（曲面/向量场/曲线积分/曲面积分）
---

# math-scene

一键生成新的数学可视化场景组件代码骨架。

## 用法

`/math-scene <类型> [参数]`

### 类型

| 类型 | 说明 |
|------|------|
| `surface` | 曲面 z=f(x,y) 场景 |
| `vector-field` | 向量场场景 |
| `line-integral` | 曲线积分场景 |
| `surface-integral` | 曲面积分场景 |

### 示例

```
/math-scene surface f(x,y)=sin(x)*cos(y) x:0~pi y:0~pi
/math-scene vector-field F=(y, -x, 0)
/math-scene line-integral r(t)=(cos(t), sin(t), t) t:0~2pi
```

## 输出

- 生成组件文件到 `components/canvas/<name>.tsx`
- 遵循项目已有的坐标映射约定: math(x,y,z) → Three.js(x, z, y)
- 使用 Zustand store 读取参数
- 使用 `<Suspense>` + 动态导入包装
- 使用 `useMemo` 优化几何体
