'use client';

import { useMemo } from 'react';
import * as THREE from 'three';
import { Line } from '@react-three/drei';
import { useStore } from '@/lib/store';
import { evaluate } from 'mathjs';

function partialDerivative(
  expr: string,
  x0: number,
  y0: number,
  variable: 'x' | 'y',
  h: number = 0.001,
): number {
  const x1 = variable === 'x' ? x0 + h : x0;
  const y1 = variable === 'y' ? y0 + h : y0;
  const x2 = variable === 'x' ? x0 - h : x0;
  const y2 = variable === 'y' ? y0 - h : y0;
  try {
    const f1 = evaluate(expr, { x: x1, y: y1 });
    const f2 = evaluate(expr, { x: x2, y: y2 });
    if (isFinite(f1) && isFinite(f2)) return (f1 - f2) / (2 * h);
  } catch { /* fall through */ }
  return 0;
}

export default function TangentPlane() {
  const funcExpr = useStore((s) => s.funcExpr);
  const tangentPoint = useStore((s) => s.tangentPoint);
  const showTangent = useStore((s) => s.showTangent);
  const domainSize = useStore((s) => {
    const { xMin, xMax, yMin, yMax } = s.bounds;
    return Math.max(xMax - xMin, yMax - yMin);
  });

  const data = useMemo(() => {
    if (!tangentPoint) return null;
    const { x: x0, y: y0 } = tangentPoint;
    let z0: number;
    try {
      z0 = evaluate(funcExpr, { x: x0, y: y0 });
      if (!isFinite(z0)) return null;
    } catch {
      return null;
    }

    const fx = partialDerivative(funcExpr, x0, y0, 'x');
    const fy = partialDerivative(funcExpr, x0, y0, 'y');

    // math normal pointing upward: (-f_x, -f_y, 1) → Three.js: (-f_x, 1, -f_y)
    const normalThree = new THREE.Vector3(-fx, 1, -fy).normalize();
    const pointThree = new THREE.Vector3(x0, z0, y0);

    // tangent plane equation coefficients: z = z0 + fx*(x - x0) + fy*(y - y0)
    // => fx*x + fy*y - z + (z0 - fx*x0 - fy*y0) = 0
    const planeEq = {
      A: fx,
      B: fy,
      C: -1,
      D: z0 - fx * x0 - fy * y0,
    };

    return { x0, y0, z0, fx, fy, normalThree, pointThree, planeEq };
  }, [funcExpr, tangentPoint]);

  if (!showTangent || !data) return null;

  const { normalThree, pointThree } = data;
  const planeSize = domainSize * 0.4;

  // Quaternion to rotate XY plane to align with tangent plane
  const quaternion = new THREE.Quaternion();
  quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), normalThree);

  // Normal line: from the point, extending in ±normal direction
  const normalLength = planeSize * 0.8;
  const lineStart = pointThree.clone().addScaledVector(normalThree, -normalLength);
  const lineEnd = pointThree.clone().addScaledVector(normalThree, normalLength);

  // Z-axis vertical line from tangent point down to base plane
  const zLineTop: [number, number, number] = [pointThree.x, pointThree.y, pointThree.z];
  const zLineBot: [number, number, number] = [pointThree.x, 0, pointThree.z];
  const zArrowSize = planeSize * 0.06;

  return (
    <group>
      {/* Tangent plane */}
      <mesh
        position={pointThree}
        quaternion={quaternion}
        renderOrder={1}
      >
        <planeGeometry args={[planeSize, planeSize]} />
        <meshBasicMaterial
          color="#60a5fa"
          transparent
          opacity={0.25}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>

      {/* Normal line */}
      <Line
        points={[lineStart, lineEnd]}
        color="#f59e0b"
        lineWidth={1.5}
      />

      {/* Z-axis vertical drop line (dashed) */}
      <Line
        points={[zLineTop, zLineBot]}
        color="#34d399"
        lineWidth={0.8}
        dashed
        dashSize={0.2}
        gapSize={0.1}
      />

      {/* Z-axis base marker (horizontal ring on ground) */}
      <mesh position={[pointThree.x, 0.02, pointThree.z]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[zArrowSize * 0.6, zArrowSize, 16]} />
        <meshBasicMaterial
          color="#34d399"
          side={THREE.DoubleSide}
          transparent
          opacity={0.7}
        />
      </mesh>

      {/* Z-axis upward arrow at tangent point */}
      <mesh position={[pointThree.x, pointThree.y + planeSize * 0.06, pointThree.z]}>
        <coneGeometry args={[zArrowSize * 0.5, zArrowSize * 1.5, 8, 1]} />
        <meshBasicMaterial color="#34d399" />
      </mesh>

      {/* Point marker */}
      <mesh position={pointThree}>
        <sphereGeometry args={[0.08 * domainSize / 3, 16, 16]} />
        <meshStandardMaterial
          color="#facc15"
          emissive="#facc15"
          emissiveIntensity={1.5}
          toneMapped={false}
        />
      </mesh>
    </group>
  );
}

export function TangentPlaneEquations() {
  const funcExpr = useStore((s) => s.funcExpr);
  const tangentPoint = useStore((s) => s.tangentPoint);
  const setTangentPoint = useStore((s) => s.setTangentPoint);

  if (!tangentPoint) return null;

  const { x: x0, y: y0 } = tangentPoint;
  let z0: number, fx: number, fy: number;
  try {
    z0 = evaluate(funcExpr, { x: x0, y: y0 });
    fx = partialDerivative(funcExpr, x0, y0, 'x');
    fy = partialDerivative(funcExpr, x0, y0, 'y');
    if (!isFinite(z0) || !isFinite(fx) || !isFinite(fy)) return null;
  } catch {
    return null;
  }

  // Simplified explicit form: z = Ax + By + C
  const C = z0 - fx * x0 - fy * y0;

  const fmtNum = (v: number): string => {
    if (Math.abs(v) < 1e-10) return '0';
    return Number(v.toFixed(6)).toString();
  };

  const fmtTerm = (coeff: number, varName: string): string => {
    if (Math.abs(coeff) < 1e-10) return '';
    const c = Number(Math.abs(coeff).toFixed(6));
    if (Math.abs(c - 1) < 1e-10) return varName;
    return `${c}${varName}`;
  };

  // Build explicit z = ... form
  const explicitA = fmtTerm(fx, 'x');
  const explicitSignB = fy >= 0 ? '+' : '-';
  const explicitBPart = Math.abs(fy) < 1e-10 ? '' : ` ${explicitSignB} ${fmtTerm(Math.abs(fy), 'y')}`;
  const explicitSignC = C >= 0 ? '+' : '-';
  const explicitCPart = ` ${explicitSignC} ${fmtNum(Math.abs(C))}`;
  const explicitZ = Math.abs(fx) < 1e-10 && Math.abs(fy) < 1e-10
    ? `z = ${fmtNum(C)}`
    : `z = ${explicitA}${explicitBPart}${explicitCPart}`;

  // Implicit form: fx*x + fy*y - z + C = 0
  const implicitSignFx = fx >= 0 ? '' : '- ';
  const implicitSignFy = fy >= 0 ? '+ ' : '- ';
  const implicitSignC = C >= 0 ? '+ ' : '- ';
  const implicitZ = '- z ';
  const implicitEq = `${implicitSignFx}${fmtTerm(Math.abs(fx), 'x')} ${implicitSignFy}${fmtTerm(Math.abs(fy), 'y')} ${implicitZ}${implicitSignC}${fmtNum(Math.abs(C))} = 0`;

  // Normal line symmetric form
  const symX = Math.abs(fx) < 1e-10 ? `x = ${fmtNum(x0)}` : `(x - ${fmtNum(x0)}) / ${fmtNum(fx)}`;
  const symY = Math.abs(fy) < 1e-10 ? `y = ${fmtNum(y0)}` : `(y - ${fmtNum(y0)}) / ${fmtNum(fy)}`;
  const symZ = `(z - ${fmtNum(z0)}) / (-1)`;

  return (
    <div className="space-y-3">
      {/* Tangent point with inline edit */}
      <div className="bg-slate-800/70 rounded-lg p-3 space-y-2">
        <div className="text-[11px] text-slate-400 uppercase tracking-wider">切点</div>
        <div className="flex gap-2 items-center">
          <input
            type="number"
            step="0.1"
            value={x0}
            onChange={(e) => setTangentPoint({ x: parseFloat(e.target.value) || 0, y: y0 })}
            className="w-20 bg-slate-900 border border-slate-700 rounded px-2 py-1 text-xs text-purple-300 font-mono text-center
                       focus:outline-none focus:border-purple-500"
          />
          <input
            type="number"
            step="0.1"
            value={y0}
            onChange={(e) => setTangentPoint({ x: x0, y: parseFloat(e.target.value) || 0 })}
            className="w-20 bg-slate-900 border border-slate-700 rounded px-2 py-1 text-xs text-purple-300 font-mono text-center
                       focus:outline-none focus:border-purple-500"
          />
          <span className="text-[11px] text-slate-500 font-mono">
            z₀ = {fmtNum(z0)}
          </span>
        </div>
      </div>

      {/* Explicit form */}
      <div className="bg-slate-800/70 rounded-lg p-3">
        <div className="text-[11px] text-slate-400 uppercase tracking-wider mb-1">切平面 (显式)</div>
        <div className="text-sm text-blue-300 font-mono break-all leading-relaxed">
          {explicitZ}
        </div>
      </div>

      {/* Implicit form */}
      <div className="bg-slate-800/70 rounded-lg p-3">
        <div className="text-[11px] text-slate-400 uppercase tracking-wider mb-1">切平面 (隐式)</div>
        <div className="text-xs text-blue-300/80 font-mono break-all leading-relaxed">
          {implicitEq}
        </div>
      </div>

      {/* Normal line - symmetric form */}
      <div className="bg-slate-800/70 rounded-lg p-3">
        <div className="text-[11px] text-slate-400 uppercase tracking-wider mb-1">法线 (对称式)</div>
        <div className="text-xs text-amber-300 font-mono leading-relaxed space-y-0.5">
          <div>{symX}</div>
          <div>{symY}</div>
          <div>{symZ}</div>
        </div>
      </div>

      {/* Normal line - parametric form */}
      <div className="bg-slate-800/70 rounded-lg p-3">
        <div className="text-[11px] text-slate-400 uppercase tracking-wider mb-1">法线 (参数式)</div>
        <div className="text-[11px] text-amber-300/80 font-mono leading-relaxed">
          (x, y, z) = ({fmtNum(x0)}, {fmtNum(y0)}, {fmtNum(z0)}) + t({fmtNum(fx)}, {fmtNum(fy)}, -1)
        </div>
      </div>
    </div>
  );
}
