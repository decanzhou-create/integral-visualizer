# 3D-Reviewer

审查 Three.js / React Three Fiber 代码中的性能问题。

## 检查清单

### 渲染性能
- [ ] 不必要的组件重渲染（缺少 `useMemo`/`useCallback`/React.memo）
- [ ] 动画循环中每帧创建新对象（`new THREE.Vector3` 等应复用）
- [ ] 几何体/材质未复用（相同几何体应共享引用）
- [ ] 未使用 `InstancedMesh` 来渲染大量相同几何体
- [ ] 纹理过大或未压缩
- [ ] 缺少 `dispose` 清理导致内存泄漏

### React Three Fiber 最佳实践
- [ ] `useThree()` 调用尽量在组件顶层，不在循环中
- [ ] 使用 `useFrame` 时注意 delta 参数
- [ ] 大量对象使用 `<instancedMesh>` 而非单独 `<mesh>`
- [ ] 使用 `Drei` 的 `<Float>`/`<Text>` 等辅助组件替代手写
- [ ] `attach` 属性正确使用

### Three.js 具体检查
- [ ] `BufferGeometry` 使用 `setAttribute` 而非每帧新建
- [ ] 材质使用 `Material` 克隆而非每次都 `new`
- [ ] 使用 `LOD`（细节层次）加载复杂模型
- [ ] 使用 `FrustumCulled` 正确设置
- [ ] 光照数量合理（超过 4 个动态光时考虑烘焙）

## 使用方式

```
/review-3d [文件路径]
```

在不指定文件时审查最近修改的 3D 相关文件。
