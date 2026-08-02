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
export type CoordinateSystem = 'cartesian' | 'polar' | 'cylindrical' | 'spherical';
export type SpecialPointType = 'max' | 'min' | 'saddle' | 'discontinuity';

export interface SpecialPointData {
  pos: [number, number, number];
  domainPos: [number, number];
  label: string;
  color: string;
  type: SpecialPointType;
  value: number;
  severity?: number;
}
export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export type ColorScheme = 'default' | 'protanopia' | 'deuteranopia' | 'tritanopia' | 'warm-paper';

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
  category: 'electrostatics' | 'magnetostatics' | 'education';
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
  surfaceColor?: string;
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
  cylindricalBounds: CylindricalBounds;
  sphericalBounds: SphericalBounds;
  cartesianTripleBounds?: CartesianTripleBounds;
  vectorField?: VectorFieldDef;
  showStreamlines?: boolean;
  showEquipotential?: boolean;
  showDivergence?: boolean;
  showCurl?: boolean;
  arrowScale?: number;
  activePreset?: string | null;
  path?: PathDef;
  showPathAnimation?: boolean;
  surface?: SurfaceDef;
  fluxField?: VectorFieldDef | null;
  showNormals?: boolean;
  showFluxArrows?: boolean;
  showSpecialPoints?: boolean;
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

export interface CylindricalBounds {
  rMin: string;
  rMax: string;
  thetaMin: number;
  thetaMax: number;
  zMin: string;
  zMax: string;
  thetaUnit: 'rad' | 'deg';
}

export interface SphericalBounds {
  rhoMin: string;
  rhoMax: string;
  thetaMin: string;
  thetaMax: string;
  phiMin: string;
  phiMax: string;
  thetaUnit: 'rad' | 'deg';
  phiUnit: 'rad' | 'deg';
}

export interface CartesianTripleBounds {
  xMin: string;
  xMax: string;
  yMin: string;
  yMax: string;
  zMin: string;
  zMax: string;
}

export interface IntegralParams {
  integralType: IntegralType;
  funcExpr: string;
  bounds: Bounds2D;
  zBounds: ZBounds;
  resolution: number;
  domainConstraint?: string;
  polarBounds: PolarBounds;
  cylindricalBounds: CylindricalBounds;
  sphericalBounds: SphericalBounds;
  cartesianTripleBounds?: CartesianTripleBounds;
}

export interface NLParams {
  mode?: VisualizationMode;
  integralType?: IntegralType;
  coordinateSystem?: CoordinateSystem;
  funcExpr?: string;
  bounds?: Partial<Bounds2D>;
  zBounds?: Partial<ZBounds>;
  resolution?: number;
  domainConstraint?: string | null;
  polarBounds?: Partial<PolarBounds>;
  cylindricalBounds?: Partial<CylindricalBounds>;
  sphericalBounds?: Partial<SphericalBounds>;
  cartesianTripleBounds?: Partial<CartesianTripleBounds>;
  components?: [string, string, string];
  domain?: '2d' | '3d';
  arrowScale?: number;
  showStreamlines?: boolean;
  showEquipotential?: boolean;
  showDivergence?: boolean;
  showCurl?: boolean;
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
  colorVersion: number;

  vectorField: VectorFieldDef;
  showStreamlines: boolean;
  streamlineDensity: number;
  showEquipotential: boolean;
  showDivergence: boolean;
  showCurl: boolean;
  arrowScale: number;
  activePreset: string | null;

  path: PathDef;
  showPathAnimation: boolean;
  particleProgress: number;
  showCurveBall: boolean;
  tangentPoint: { x: number; y: number } | null;
  showTangent: boolean;

  surface: SurfaceDef;
  fluxField: VectorFieldDef | null;
  showNormals: boolean;
  showFluxArrows: boolean;

  showSpecialPoints: boolean;
  showCompare: boolean;
  compareFuncExpr: string;

  uiState: UIState;
  bookmarks: Bookmark[];
  history: SerializableState[];
  canvasColors: CanvasColors;
  chatMessages: ChatMessage[];

  setVisualizationMode: (m: VisualizationMode) => void;
  setCoordinateSystem: (c: CoordinateSystem) => void;
  setColorScheme: (c: ColorScheme) => void;
  setType: (t: IntegralType) => void;
  setFuncExpr: (expr: string) => void;
  setDomainConstraint: (expr: string | undefined) => void;
  setBounds: (bounds: Partial<Bounds2D>) => void;
  setZBounds: (z: Partial<ZBounds>) => void;
  setResolution: (r: number) => void;
  setAll: (params: NLParams) => void;
  setPolarBounds: (pb: Partial<PolarBounds>) => void;
  setCylindricalBounds: (cb: Partial<CylindricalBounds>) => void;
  setSphericalBounds: (sb: Partial<SphericalBounds>) => void;
  setCartesianTripleBounds: (cb: Partial<CartesianTripleBounds>) => void;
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
  setShowCurveBall: (v: boolean) => void;
  setTangentPoint: (p: { x: number; y: number } | null) => void;
  setShowTangent: (v: boolean) => void;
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
  setShowSpecialPoints: (v: boolean) => void;
  setCanvasColors: (c: Partial<CanvasColors>) => void;
  setShowCompare: (v: boolean) => void;
  setCompareFuncExpr: (expr: string) => void;
  addChatMessage: (msg: ChatMessage) => void;
  replaceLastAssistant: (content: string) => void;
  clearChatMessages: () => void;
}

export interface ParseAPIResponse {
  success: boolean;
  params?: NLParams;
  error?: string;
  displayText?: string;
  explanation?: string;
}
