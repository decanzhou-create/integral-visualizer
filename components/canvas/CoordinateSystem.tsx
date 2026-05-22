'use client';

import { Line, Text } from '@react-three/drei';
import { useStore } from '@/lib/store';

interface Props {
  size: number;
}

function axisPoints(length: number, dir: 'x' | 'y' | 'z'): [number, number, number][] {
  const l = dir === 'x' ? length : 0;
  const h = dir === 'y' ? length : 0;
  const d = dir === 'z' ? length : 0;
  return [
    [-l, -h, -d],
    [l, h, d],
  ];
}

function Axis({
  dir,
  length,
  color,
  label,
}: {
  dir: 'x' | 'y' | 'z';
  length: number;
  color: string;
  label: string;
}) {
  const pts = axisPoints(length, dir);
  const half = length * 1.1;
  const pos: [number, number, number] =
    dir === 'x' ? [half, 0, 0] : dir === 'y' ? [0, half, 0] : [0, 0, half];

  return (
    <group>
      <Line points={pts} color={color} lineWidth={1.5} />
      <Text
        position={pos}
        fontSize={0.3}
        color={color}
        anchorX="center"
        anchorY="middle"
      >
        {label}
      </Text>
    </group>
  );
}

export default function CoordinateSystem({ size }: Props) {
  const axisColorX = useStore((s) => s.canvasColors.axisX);
  const axisColorY = useStore((s) => s.canvasColors.axisY);
  const axisColorZ = useStore((s) => s.canvasColors.axisZ);

  return (
    <group>
      {/* Origin point */}
      <mesh position={[0, 0, 0]}>
        <sphereGeometry args={[0.05, 16, 16]} />
        <meshBasicMaterial color="#333" />
      </mesh>

      {/* Axes */}
      <Axis dir="x" length={size} color={axisColorX} label="X" />
      <Axis dir="y" length={size} color={axisColorY} label="Y" />
      <Axis dir="z" length={size} color={axisColorZ} label="Z" />

      {/* Tick marks on X axis */}
      {Array.from({ length: Math.floor(size) * 2 + 1 }, (_, i) => {
        const x = -size + i * 0.5;
        if (Math.abs(x) < 0.01) return null;
        return (
          <mesh key={`tx-${x}`} position={[x, -0.15, 0]}>
            <boxGeometry args={[0.02, 0.08, 0.02]} />
            <meshBasicMaterial color={axisColorX} />
          </mesh>
        );
      })}

      {/* Tick marks on Z axis (displayed in 3D as Z, but maps to math Y) */}
      {Array.from({ length: Math.floor(size) * 2 + 1 }, (_, i) => {
        const z = -size + i * 0.5;
        if (Math.abs(z) < 0.01) return null;
        return (
          <mesh key={`tz-${z}`} position={[0, -0.15, z]}>
            <boxGeometry args={[0.02, 0.08, 0.02]} />
            <meshBasicMaterial color={axisColorZ} />
          </mesh>
        );
      })}
    </group>
  );
}
