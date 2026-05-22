export interface Bounds2D {
  xMin: number;
  xMax: number;
  yMin: number;
  yMax: number;
}

export interface ZBounds {
  zMin: number;
  zMax: number;
}

export type IntegralType = 'double' | 'triple';
export type VisualizationMode = 'integral' | 'vector-field' | 'line-integral' | 'surface-integral';
export type CoordinateSystem = 'cartesian' | 'polar';
export type ColorScheme = 'default' | 'protanopia' | 'deuteranopia' | 'tritanopia';

export interface VectorFieldDef {
  components: [string, string, string];
  domain: '2d' | '3d';
}

export interface PathDef {
  xExpr: string;
  yExpr: string;
  zExpr: string;
  tMin: number;
  tMax: number;
  samples: number;
}

export interface SurfaceDef {
  xExpr: string;
  yExpr: string;
  zExpr: string;
  uMin: number;
  uMax: number;
  vMin: number;
  vMax: number;
  resolution: number;
}

export interface PhysicsPreset {
  id: string;
  name: string;
  label: string;
  category: 'electrostatics' | 'magnetostatics';
  vectorField: VectorFieldDef;
  constants?: Record<string, number>;
  description: string;
  defaultBounds: Bounds2D;
  defaultZBounds?: ZBounds;
}

export interface UIState {
  leftPanelOpen: boolean;
  rightPanelOpen: boolean;
  mobileMenuOpen: boolean;
}

export interface CanvasColors {
  background: string;
  grid: string;
  axisX: string;
  axisY: string;
  axisZ: string;
}

export interface SerializableState {
  visualizationMode: VisualizationMode;
  coordinateSystem: CoordinateSystem;
  colorScheme: ColorScheme;
  integralType: IntegralType;
  funcExpr: string;
  bounds: Bounds2D;
  zBounds: ZBounds;
  resolution: number;
  domainConstraint?: string;
  polarBounds: PolarBounds;
  vectorField?: VectorFieldDef;
  showStreamlines?: boolean;
  showEquipotential?: boolean;
  arrowScale?: number;
  activePreset?: string | null;
  path?: PathDef;
  showPathAnimation?: boolean;
  surface?: SurfaceDef;
  fluxField?: VectorFieldDef | null;
  showNormals?: boolean;
  showFluxArrows?: boolean;
  canvasColors?: CanvasColors;
  animSubdivisions: number;
  animSpeed: number;
  sweepMode: 'off' | 'x-first' | 'y-first';
}

export interface Bookmark {
  id: string;
  name: string;
  createdAt: number;
  state: SerializableState;
}

export interface PolarBounds {
  rMin: number;
  rMax: number;
  thetaMin: number;
  thetaMax: number;
  thetaUnit: 'rad' | 'deg';
}

export interface IntegralParams {
  integralType: IntegralType;
  funcExpr: string;
  bounds: Bounds2D;
  zBounds: ZBounds;
  resolution: number;
  domainConstraint?: string;
  polarBounds: PolarBounds;
}

export interface NLParams {
  mode?: VisualizationMode;
  integralType?: IntegralType;
  funcExpr?: string;
  bounds?: Partial<Bounds2D>;
  zBounds?: Partial<ZBounds>;
  resolution?: number;
  domainConstraint?: string | null;
  components?: [string, string, string];
  domain?: '2d' | '3d';
  arrowScale?: number;
  showStreamlines?: boolean;
  showEquipotential?: boolean;
  path?: Partial<PathDef>;
  showPathAnimation?: boolean;
  surface?: Partial<SurfaceDef>;
  fluxField?: VectorFieldDef | null;
  showNormals?: boolean;
  showFluxArrows?: boolean;
}

export interface AnimationState {
  animPlaying: boolean;
  animStep: number;
  animSubdivisions: number;
  animSpeed: number;
  animPhase: 'building' | 'complete';
  sweepMode: 'off' | 'x-first' | 'y-first';
  sweepPosition: number;
  selectedPrism: { i: number; j: number } | null;
}

export interface AppState extends IntegralParams, AnimationState {
  visualizationMode: VisualizationMode;
  coordinateSystem: CoordinateSystem;
  colorScheme: ColorScheme;

  vectorField: VectorFieldDef;
  showStreamlines: boolean;
  streamlineDensity: number;
  showEquipotential: boolean;
  arrowScale: number;
  activePreset: string | null;

  path: PathDef;
  showPathAnimation: boolean;
  particleProgress: number;

  surface: SurfaceDef;
  fluxField: VectorFieldDef | null;
  showNormals: boolean;
  showFluxArrows: boolean;

  uiState: UIState;
  bookmarks: Bookmark[];
  history: SerializableState[];
  canvasColors: CanvasColors;

  setVisualizationMode: (m: VisualizationMode) => void;
  setCoordinateSystem: (c: CoordinateSystem) => void;
  setColorScheme: (c: ColorScheme) => void;
  setType: (t: IntegralType) => void;
  setFuncExpr: (expr: string) => void;
  setBounds: (bounds: Partial<Bounds2D>) => void;
  setZBounds: (z: Partial<ZBounds>) => void;
  setResolution: (r: number) => void;
  setAll: (params: NLParams) => void;
  setPolarBounds: (pb: Partial<PolarBounds>) => void;
  setAnimPlaying: (p: boolean) => void;
  setAnimStep: (s: number) => void;
  setAnimSubdivisions: (n: number) => void;
  setAnimSpeed: (s: number) => void;
  resetAnimation: () => void;
  setSweepMode: (m: 'off' | 'x-first' | 'y-first') => void;
  setSweepPosition: (p: number) => void;
  setSelectedPrism: (p: { i: number; j: number } | null) => void;
  setVectorField: (f: Partial<VectorFieldDef>) => void;
  setPath: (p: Partial<PathDef>) => void;
  setShowPathAnimation: (v: boolean) => void;
  setParticleProgress: (p: number) => void;
  setSurface: (s: Partial<SurfaceDef>) => void;
  setFluxField: (f: VectorFieldDef | null) => void;
  toggleUI: (panel: 'left' | 'right' | 'mobileMenu') => void;
  applyPreset: (presetId: string) => void;
  addBookmark: (name: string) => void;
  removeBookmark: (id: string) => void;
  restoreBookmark: (id: string) => void;
  pushHistory: () => void;
  restoreHistory: (index: number) => void;
  clearHistory: () => void;
  setCanvasColors: (c: Partial<CanvasColors>) => void;
}

export interface ParseAPIResponse {
  success: boolean;
  params?: NLParams;
  error?: string;
  displayText?: string;
  explanation?: string;
}
