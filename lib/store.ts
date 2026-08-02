import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { AppState, IntegralType, Bounds2D, ZBounds, VisualizationMode, CoordinateSystem, ColorScheme, SerializableState, CanvasColors, VectorFieldDef, PathDef, SurfaceDef, CylindricalBounds, SphericalBounds, PolarBounds, CartesianTripleBounds } from './types';
import { PHYSICS_PRESETS } from './physics-presets';

let historyDebounceTimer: ReturnType<typeof setTimeout> | null = null;

function captureSnapshot(s: AppState): SerializableState {
  return {
    visualizationMode: s.visualizationMode,
    coordinateSystem: s.coordinateSystem,
    colorScheme: s.colorScheme,
    integralType: s.integralType,
    funcExpr: s.funcExpr,
    bounds: { ...s.bounds },
    zBounds: { ...s.zBounds },
    resolution: s.resolution,
    domainConstraint: s.domainConstraint,
    polarBounds: { ...s.polarBounds },
    cylindricalBounds: { ...s.cylindricalBounds },
    sphericalBounds: { ...s.sphericalBounds },
    cartesianTripleBounds: s.cartesianTripleBounds ? { ...s.cartesianTripleBounds } : undefined,
    vectorField: s.vectorField ? { ...s.vectorField, components: [...s.vectorField.components] } : undefined,
    showStreamlines: s.showStreamlines,
    showEquipotential: s.showEquipotential,
    showDivergence: s.showDivergence,
    showCurl: s.showCurl,
    arrowScale: s.arrowScale,
    activePreset: s.activePreset,
    path: s.path ? { ...s.path } : undefined,
    showPathAnimation: s.showPathAnimation,
    surface: s.surface ? { ...s.surface } : undefined,
    fluxField: s.fluxField ? { ...s.fluxField, components: [...s.fluxField.components] } : null,
    showNormals: s.showNormals,
    showFluxArrows: s.showFluxArrows,
    showSpecialPoints: s.showSpecialPoints,
    canvasColors: s.canvasColors ? { ...s.canvasColors } : undefined,
    animSubdivisions: s.animSubdivisions,
    animSpeed: s.animSpeed,
    sweepMode: s.sweepMode,
  };
}

function restoreSnapshot(snapshot: SerializableState): Partial<AppState> {
  return {
    visualizationMode: snapshot.visualizationMode,
    coordinateSystem: snapshot.coordinateSystem,
    colorScheme: snapshot.colorScheme,
    integralType: snapshot.integralType,
    funcExpr: snapshot.funcExpr,
    bounds: { ...snapshot.bounds },
    zBounds: { ...snapshot.zBounds },
    resolution: snapshot.resolution,
    domainConstraint: snapshot.domainConstraint,
    polarBounds: { ...snapshot.polarBounds },
    cylindricalBounds: { ...snapshot.cylindricalBounds },
    sphericalBounds: { ...snapshot.sphericalBounds },
    cartesianTripleBounds: snapshot.cartesianTripleBounds ? { ...snapshot.cartesianTripleBounds } : undefined,
    vectorField: snapshot.vectorField ? { ...snapshot.vectorField, components: [...snapshot.vectorField.components] as [string, string, string] } : undefined,
    showStreamlines: snapshot.showStreamlines,
    showEquipotential: snapshot.showEquipotential,
    showDivergence: snapshot.showDivergence,
    showCurl: snapshot.showCurl,
    arrowScale: snapshot.arrowScale,
    activePreset: snapshot.activePreset,
    path: snapshot.path ? { ...snapshot.path } : undefined,
    showPathAnimation: snapshot.showPathAnimation,
    surface: snapshot.surface ? { ...snapshot.surface } : undefined,
    fluxField: snapshot.fluxField ? { ...snapshot.fluxField, components: [...snapshot.fluxField.components] as [string, string, string] } : null,
    showNormals: snapshot.showNormals,
    showFluxArrows: snapshot.showFluxArrows,
    showSpecialPoints: snapshot.showSpecialPoints,
    canvasColors: snapshot.canvasColors ? { ...snapshot.canvasColors } : undefined,
    animSubdivisions: snapshot.animSubdivisions,
    animSpeed: snapshot.animSpeed,
    sweepMode: snapshot.sweepMode,
  };
}

export const useStore = create<AppState>()(
  persist(
    (set) => ({
      // ── Mode ──
      visualizationMode: 'integral' as VisualizationMode,
      coordinateSystem: 'cartesian' as CoordinateSystem,
      colorScheme: 'warm-paper' as ColorScheme,
      colorVersion: 0,

      // ── Integral ──
      integralType: 'double' as IntegralType,
      funcExpr: 'x*x + y*y',
      bounds: { xMin: -5, xMax: 5, yMin: -5, yMax: 5 },
      zBounds: { zMin: -5, zMax: 5 },
      resolution: 50,
      domainConstraint: undefined,
      polarBounds: {
        rMin: 0, rMax: 5,
        thetaMin: 0, thetaMax: 2 * Math.PI,
        thetaUnit: 'rad' as const,
      },
      cylindricalBounds: {
        rMin: '0', rMax: '5',
        thetaMin: 0, thetaMax: 2 * Math.PI,
        zMin: '-5', zMax: '5',
        thetaUnit: 'rad' as const,
      } as CylindricalBounds,
      sphericalBounds: {
        rhoMin: '0', rhoMax: '5',
        thetaMin: '0', thetaMax: '2*pi',
        phiMin: '0', phiMax: 'pi',
        thetaUnit: 'rad' as const,
        phiUnit: 'rad' as const,
      } as SphericalBounds,
      cartesianTripleBounds: {
        xMin: '-5', xMax: '5',
        yMin: '-5', yMax: '5',
        zMin: '-5', zMax: '5',
      } as CartesianTripleBounds,

      // ── Vector Field ──
      vectorField: {
        components: ['-y', 'x', '0'],
        domain: '2d' as const,
      },
      showStreamlines: false,
      streamlineDensity: 10,
      showEquipotential: false,
      showDivergence: false,
      showCurl: false,
      arrowScale: 0.8,
      activePreset: null,

      // ── Line Integral ──
      path: {
        xExpr: 'cos(t)',
        yExpr: 'sin(t)',
        zExpr: '0',
        tMin: 0,
        tMax: 2 * Math.PI,
        samples: 200,
      },
      showPathAnimation: false,
      particleProgress: 0,
      showCurveBall: false,
      tangentPoint: null,
      showTangent: false,

      // ── Surface Integral ──
      surface: {
        xExpr: 'sin(u)*cos(v)',
        yExpr: 'sin(u)*sin(v)',
        zExpr: 'cos(u)',
        uMin: 0,
        uMax: Math.PI,
        vMin: 0,
        vMax: 2 * Math.PI,
        resolution: 40,
      },
      fluxField: null,
      showNormals: false,
      showFluxArrows: false,

      showSpecialPoints: true,
      showCompare: false,
      compareFuncExpr: 'x*x + y*y',

      // ── Animation ──
      animPlaying: false,
      animStep: 0,
      animSubdivisions: 6,
      animSpeed: 3,
      animPhase: 'complete' as const,
      sweepMode: 'off' as const,
      sweepPosition: 0,
      selectedPrism: null,

      // ── UI State ──
      uiState: {
        leftPanelOpen: true,
        rightPanelOpen: true,
        mobileMenuOpen: false,
      },

      // ── Bookmarks ──
      bookmarks: [],
      history: [],
      canvasColors: {
        background: '#fef4ee',
        grid: '#b5c1a7',
        axisX: '#c0a090',
        axisY: '#8a9e7c',
        axisZ: '#9a8a9c',
        surfaceColor: '#8fa87a',
      } as CanvasColors,

      // ── Chat ──
      chatMessages: [],

      // ── Actions: Mode ──
      setVisualizationMode: (m) =>
        set((s) => ({
          visualizationMode: m,
          history: [captureSnapshot(s), ...s.history].slice(0, 20),
        })),
      setCoordinateSystem: (c) =>
        set((s) => ({
          coordinateSystem: c,
          history: [captureSnapshot(s), ...s.history].slice(0, 20),
        })),
      setColorScheme: (c) =>
        set((s) => ({
          colorScheme: c,
          colorVersion: s.colorVersion + 1,
          canvasColors: {
            ...s.canvasColors,
            ...(c === 'warm-paper'
              ? { background: '#fef4ee', grid: '#b5c1a7', axisX: '#c0a090', axisY: '#8a9e7c', axisZ: '#9a8a9c', surfaceColor: '#8fa87a' }
              : { background: '#0f0f24', grid: '#d4ccbe', axisX: '#c4554d', axisY: '#5a9e7e', axisZ: '#5b8c9e', surfaceColor: undefined }),
          },
        })),

      // ── Actions: Integral ──
      setType: (t) =>
        set((s) => ({
          integralType: t,
          funcExpr: t === 'triple' ? '1' : 'x*x + y*y',
          history: [captureSnapshot(s), ...s.history].slice(0, 20),
        })),
      setFuncExpr: (expr) => {
        set({ funcExpr: expr });
        // Debounce: only save history after user stops typing
        if (historyDebounceTimer) clearTimeout(historyDebounceTimer);
        historyDebounceTimer = setTimeout(() => {
          const s = useStore.getState();
          useStore.setState({
            history: [captureSnapshot(s), ...s.history].slice(0, 20),
          });
        }, 800);
      },
      setDomainConstraint: (expr) => {
        set({ domainConstraint: expr });
        if (historyDebounceTimer) clearTimeout(historyDebounceTimer);
        historyDebounceTimer = setTimeout(() => {
          const s = useStore.getState();
          useStore.setState({
            history: [captureSnapshot(s), ...s.history].slice(0, 20),
          });
        }, 800);
      },
      setBounds: (bounds) => {
        set((s) => ({ bounds: { ...s.bounds, ...bounds } }));
        if (historyDebounceTimer) clearTimeout(historyDebounceTimer);
        historyDebounceTimer = setTimeout(() => {
          const s = useStore.getState();
          useStore.setState({
            history: [captureSnapshot(s), ...s.history].slice(0, 20),
          });
        }, 600);
      },
      setZBounds: (z) =>
        set((s) => ({ zBounds: { ...s.zBounds, ...z } })),
      setResolution: (r) =>
        set({ resolution: Math.max(10, Math.min(200, r)) }),
      setPolarBounds: (pb) =>
        set((s) => ({ polarBounds: { ...s.polarBounds, ...pb } })),
      setCylindricalBounds: (cb) =>
        set((s) => ({ cylindricalBounds: { ...s.cylindricalBounds, ...cb } })),
      setSphericalBounds: (sb) =>
        set((s) => ({ sphericalBounds: { ...s.sphericalBounds, ...sb } })),
      setCartesianTripleBounds: (cb) =>
        set((s) => ({
          cartesianTripleBounds: { ...s.cartesianTripleBounds!, ...cb },
        })),
      setAll: (params) => {
        const p = { ...params } as Record<string, unknown>;
        // Map legacy 'type' field from API/client-parser to 'integralType'
        if ('type' in p) {
          p.integralType = p.type;
          delete p.type;
        }
        set((s) => {
          const result: Partial<AppState> = {};

          // Mode switching
          if (p.mode !== undefined) result.visualizationMode = p.mode as VisualizationMode;
          if (p.coordinateSystem !== undefined) result.coordinateSystem = p.coordinateSystem as CoordinateSystem;
          if (p.integralType !== undefined) result.integralType = p.integralType as IntegralType;
          if (p.funcExpr !== undefined) result.funcExpr = p.funcExpr as string;
          if (p.resolution !== undefined) result.resolution = Math.max(10, Math.min(200, p.resolution as number));
          if (p.domainConstraint !== undefined) result.domainConstraint = p.domainConstraint as string | undefined;
          if (p.arrowScale !== undefined) result.arrowScale = p.arrowScale as number;
          if (p.showStreamlines !== undefined) result.showStreamlines = p.showStreamlines as boolean;
          if (p.showEquipotential !== undefined) result.showEquipotential = p.showEquipotential as boolean;
          if (p.showDivergence !== undefined) result.showDivergence = p.showDivergence as boolean;
          if (p.showCurl !== undefined) result.showCurl = p.showCurl as boolean;
          if (p.showNormals !== undefined) result.showNormals = p.showNormals as boolean;
          if (p.showFluxArrows !== undefined) result.showFluxArrows = p.showFluxArrows as boolean;
          if (p.showPathAnimation !== undefined) result.showPathAnimation = p.showPathAnimation as boolean;
          if (p.showSpecialPoints !== undefined) result.showSpecialPoints = p.showSpecialPoints as boolean;
          if (p.sweepMode !== undefined) result.sweepMode = p.sweepMode as AppState['sweepMode'];

          // Nested merges
          if (p.bounds) result.bounds = { ...s.bounds, ...(p.bounds as Partial<Bounds2D>) };
          if (p.zBounds) result.zBounds = { ...s.zBounds, ...(p.zBounds as Partial<ZBounds>) };
          if (p.polarBounds) result.polarBounds = { ...s.polarBounds, ...(p.polarBounds as Partial<PolarBounds>) };
          if (p.cylindricalBounds) result.cylindricalBounds = { ...s.cylindricalBounds, ...(p.cylindricalBounds as Partial<CylindricalBounds>) };
          if (p.sphericalBounds) result.sphericalBounds = { ...s.sphericalBounds, ...(p.sphericalBounds as Partial<SphericalBounds>) };
          if (p.cartesianTripleBounds) result.cartesianTripleBounds = { ...s.cartesianTripleBounds!, ...(p.cartesianTripleBounds as Partial<CartesianTripleBounds>) };
          if (p.path) result.path = { ...s.path, ...(p.path as Partial<PathDef>) };
          if (p.surface) result.surface = { ...s.surface, ...(p.surface as Partial<SurfaceDef>) };

          // Vector field: components + domain (shared across modes)
          if (p.components || p.domain) {
            const vf = { ...s.vectorField };
            if (p.components) vf.components = p.components as [string, string, string];
            if (p.domain) vf.domain = p.domain as '2d' | '3d';
            result.vectorField = vf;
          }

          // Flux field (surface-integral mode)
          if ('fluxField' in p) result.fluxField = p.fluxField as VectorFieldDef | null;

          return result;
        });
      },

      // ── Actions: Animation ──
      setAnimPlaying: (p) => set({ animPlaying: p }),
      setAnimStep: (s) => set({ animStep: s }),
      setAnimSubdivisions: (n) =>
        set({ animSubdivisions: Math.max(2, Math.min(500, n)) }),
      setAnimSpeed: (s) =>
        set({ animSpeed: Math.max(1, Math.min(10, s)) }),
      resetAnimation: () =>
        set({
          animPlaying: false,
          animStep: 0,
          animPhase: 'complete',
        }),
      setSweepMode: (m) => set({ sweepMode: m, sweepPosition: 0 }),
      setSweepPosition: (p) => set({ sweepPosition: p }),
      setSelectedPrism: (p) => set({ selectedPrism: p }),

      // ── Actions: Vector Field ──
      setVectorField: (f) =>
        set((s) => ({ vectorField: { ...s.vectorField, ...f } })),
      setPath: (p) => set((s) => ({ path: { ...s.path, ...p } })),
      setShowPathAnimation: (v) => set({ showPathAnimation: v }),
      setShowSpecialPoints: (v) => set({ showSpecialPoints: v }),
      setParticleProgress: (p) => set({ particleProgress: p }),
      setShowCurveBall: (v) => set({ showCurveBall: v }),
      setTangentPoint: (p) => set({ tangentPoint: p, showTangent: p !== null }),
      setShowTangent: (v) => set({ showTangent: v }),
      setSurface: (srf) =>
        set((s) => ({ surface: { ...s.surface, ...srf } })),
      setFluxField: (f) => set({ fluxField: f }),

      // ── Actions: UI ──
      toggleUI: (panel) =>
        set((s) => {
          const ui = { ...s.uiState };
          if (panel === 'left') ui.leftPanelOpen = !ui.leftPanelOpen;
          if (panel === 'right') ui.rightPanelOpen = !ui.rightPanelOpen;
          if (panel === 'mobileMenu') ui.mobileMenuOpen = !ui.mobileMenuOpen;
          return { uiState: ui };
        }),

      // ── Actions: Presets & Bookmarks ──
      applyPreset: (presetId) =>
        set((s) => {
          const preset = PHYSICS_PRESETS.find((p) => p.id === presetId);
          if (!preset) return { activePreset: presetId };
          return {
            activePreset: presetId,
            visualizationMode: 'vector-field' as VisualizationMode,
            vectorField: { ...preset.vectorField },
            bounds: { ...s.bounds, ...preset.defaultBounds },
            zBounds: preset.defaultZBounds
              ? { ...s.zBounds, ...preset.defaultZBounds }
              : s.zBounds,
            history: [captureSnapshot(s), ...s.history].slice(0, 20),
          };
        }),
      addBookmark: (name) =>
        set((s) => ({
          bookmarks: [
            ...s.bookmarks,
            {
              id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
              name,
              createdAt: Date.now(),
              state: captureSnapshot(s),
            },
          ],
        })),
      removeBookmark: (id) =>
        set((s) => ({
          bookmarks: s.bookmarks.filter((b) => b.id !== id),
        })),
      restoreBookmark: (id) =>
        set((s) => {
          const bm = s.bookmarks.find((b) => b.id === id);
          if (!bm) return {};
          return restoreSnapshot(bm.state);
        }),

      // ── Actions: History ──
      pushHistory: () =>
        set((s) => ({
          history: [captureSnapshot(s), ...s.history].slice(0, 20),
        })),
      restoreHistory: (index) =>
        set((s) => {
          const snap = s.history[index];
          if (!snap) return {};
          return restoreSnapshot(snap);
        }),
      clearHistory: () => set({ history: [] }),

      // ── Actions: Canvas Colors ──
      setCanvasColors: (c) =>
        set((s) => ({ canvasColors: { ...s.canvasColors, ...c }, colorVersion: s.colorVersion + 1 })),

      setShowCompare: (v) => set({ showCompare: v }),
      setCompareFuncExpr: (expr) => set({ compareFuncExpr: expr }),

      // ── Actions: Chat ──
      addChatMessage: (msg) =>
        set((s) => ({ chatMessages: [...s.chatMessages, msg] })),
      replaceLastAssistant: (content) =>
        set((s) => {
          const msgs = s.chatMessages.slice();
          const idx = msgs.length - 1;
          if (idx >= 0 && msgs[idx].role === "assistant") {
            msgs[idx] = { role: "assistant", content };
          } else {
            msgs.push({ role: "assistant", content });
          }
          return { chatMessages: msgs };
        }),
      clearChatMessages: () => set({ chatMessages: [] }),
    }),
    {
      name: 'integral-visualizer-storage',
      version: 2,
      migrate: (persisted: unknown, version: number) => {
        // v1 → v2: 默认配色从 deep 改为 warm-paper，旧数据里 colorScheme === 'default'
        // 且 canvas 颜色仍为深色底时，一并升级为暖纸，保证老用户看到新默认主题。
        if (version < 2) {
          const p = persisted as {
            colorScheme?: ColorScheme;
            canvasColors?: Partial<CanvasColors>;
          };
          if (p && p.colorScheme === 'default') {
            return {
              ...p,
              colorScheme: 'warm-paper' as ColorScheme,
              canvasColors: {
                ...p.canvasColors,
                background: '#fef4ee',
                grid: '#b5c1a7',
                axisX: '#c0a090',
                axisY: '#8a9e7c',
                axisZ: '#9a8a9c',
                surfaceColor: '#8fa87a',
              },
            };
          }
        }
        return persisted;
      },
      partialize: (state) => ({
        bookmarks: state.bookmarks,
        history: state.history,
        colorScheme: state.colorScheme,
        canvasColors: state.canvasColors,
        chatMessages: state.chatMessages,
      }),
    }
  )
);
