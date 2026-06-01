import * as THREE from 'three';
import { useStore } from './store';
import type { ColorScheme } from './types';

type ColorFn = (t: number) => [number, number, number];

// Global override for warm-paper surface color
let _customSurfaceColor: string | undefined;

export function setCustomSurfaceColor(color: string | undefined) {
  _customSurfaceColor = color;
}

// Auto-sync from store (lazy init)
let _subscribed = false;
function ensureSubscribed() {
  if (_subscribed || typeof window === 'undefined') return;
  _subscribed = true;
  // Read initial value
  const initial = useStore.getState().canvasColors?.surfaceColor;
  if (initial) _customSurfaceColor = initial;
  // Track last seen values to detect changes
  let lastColor = _customSurfaceColor;
  // Subscribe to all changes, update if surfaceColor changed
  useStore.subscribe((state) => {
    const sc = (state as any).canvasColors?.surfaceColor as string | undefined;
    if (sc !== lastColor) {
      lastColor = sc;
      _customSurfaceColor = sc;
    }
  });
}

const SCHEMES: Record<ColorScheme, ColorFn> = {
  default: (t) => {
    const hue = (1 - Math.max(0, Math.min(1, t))) * 0.66;
    const color = new THREE.Color();
    color.setHSL(hue, 0.85, 0.55);
    return [color.r, color.g, color.b];
  },

  // Blue-to-yellow (safe for protanopia / deuteranopia)
  protanopia: (t) => {
    const c = Math.max(0, Math.min(1, t));
    // Blue (0,0,1) → Cyan (0,1,1) → Yellow (1,1,0)
    const r = c;
    const g = c * 0.95;
    const b = 1 - c;
    return [r, g, b];
  },

  // Blue-to-orange (alternative safe palette)
  deuteranopia: (t) => {
    const c = Math.max(0, Math.min(1, t));
    // Dark blue → Light blue → White → Orange
    const r = c * 1.0;
    const g = c * 0.55;
    const b = 1 - c * 0.7;
    return [r, g, b];
  },

  // Red-to-cyan (safe for tritanopia)
  tritanopia: (t) => {
    const c = Math.max(0, Math.min(1, t));
    // Red (1,0,0) → Magenta (1,0,1) → Cyan (0,1,1)
    const r = 1 - c;
    const g = c;
    const b = c * 0.9;
    return [r, g, b];
  },

  // Warm paper: mung bean green (customizable)
  'warm-paper': (_t) => {
    ensureSubscribed();
    if (_customSurfaceColor) {
      const c = new THREE.Color(_customSurfaceColor);
      return [c.r, c.g, c.b];
    }
    return [0.561, 0.659, 0.478];
  },
};

export function colorForScheme(scheme: ColorScheme, t: number): THREE.Color {
  const fn = SCHEMES[scheme] || SCHEMES.default;
  const [r, g, b] = fn(t);
  return new THREE.Color(r, g, b);
}

export function useColorForValue(t: number): THREE.Color {
  const scheme = useStore((s) => s.colorScheme);
  return colorForScheme(scheme, t);
}
