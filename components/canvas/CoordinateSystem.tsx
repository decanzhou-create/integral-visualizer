'use client';

import { Line, Text } from '@react-three/drei';
import { useStore } from '@/lib/store';

interface Props {
  size: number;
}

// Math (x,y,z) → Three.js (x,z,y):
//   math X → Three.js X (horizontal)
//   math Y → Three.js Z (horizontal)
//   math Z → Three.js Y (vertical)

function axisPoints(length: number, dir: 'x' | 'y' | 'z'): [number, number, number][] {
  const l = length;
  if (dir === 'x') return [[-l, 0, 0], [l, 0, 0]];
  if (dir === 'y') return [[0, 0, -l], [0, 0, l]];
  return [[0, -l, 0], [0, l, 0]];
}

function formatTickLabel(value: number): string {
  return Number(value.toFixed(10)).toString();
}

function generateTickPositions(length: number, increment: number): number[] {
  const positions: number[] = [];
  const count = Math.floor(length / increment);
  const maxTicks = 300;
  const step = count > maxTicks ? Math.ceil(count / maxTicks) : 1;
  for (let i = -count; i <= count; i++) {
    if (step > 1 && i % step !== 0) continue;
    const pos = i * increment;
    if (Math.abs(pos) < 0.001) continue;
    positions.push(pos);
  }
  return positions;
}

function Axis({
  dir,
  length,
  color,
  label,
  tickIncrement,
}: {
  dir: 'x' | 'y' | 'z';
  length: number;
  color: string;
  label: string;
  tickIncrement: number;
}) {
  const pts = axisPoints(length, dir);
  const half = length * 1.1;
  const labelPos: [number, number, number] =
    dir === 'x' ? [half, 0, 0] : dir === 'y' ? [0, 0, half] : [0, half, 0];

  const ticks = generateTickPositions(length, tickIncrement);

  const tickLabelPos = (val: number): [number, number, number] => {
    if (dir === 'x') return [val, -0.35, 0];
    if (dir === 'y') return [0, -0.35, val];
    return [-0.35, val, 0];
  };

  const tickMeshPos = (val: number): [number, number, number] => {
    if (dir === 'x') return [val, -0.15, 0];
    if (dir === 'y') return [0, -0.15, val];
    return [-0.15, val, 0];
  };

  const tickBoxArgs: [number, number, number] =
    dir === 'z' ? [0.08, 0.02, 0.02] : [0.02, 0.08, 0.02];

  return (
    <group>
      <Line points={pts} color={color} lineWidth={1.5} />
      <Text
        position={labelPos}
        fontSize={0.3}
        color={color}
        anchorX="center"
        anchorY="middle"
      >
        {label}
      </Text>
      {ticks.map((val) => (
        <group key={`tick-${dir}-${val}`}>
          <mesh position={tickMeshPos(val)}>
            <boxGeometry args={tickBoxArgs} />
            <meshBasicMaterial color={color} />
          </mesh>
          <Text
            position={tickLabelPos(val)}
            fontSize={0.4}
            color={color}
            anchorX="center"
            anchorY="middle"
          >
            {formatTickLabel(val)}
          </Text>
        </group>
      ))}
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

      <Axis dir="x" length={size} color={axisColorX} label="X" tickIncrement={1} />
      <Axis dir="y" length={size} color={axisColorY} label="Y" tickIncrement={1} />
      <Axis dir="z" length={size} color={axisColorZ} label="Z" tickIncrement={1} />
    </group>
  );
}
