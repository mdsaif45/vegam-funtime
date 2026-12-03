export const SPACING = {
  containerMax: '1200px',
  pagePaddingX: 'clamp(1.25rem, 3vw, 2.5rem)',
  sectionGapHub: '3.5rem',
  sectionGapArena: '1.25rem',
  cardPadding: '1.5rem',
  cardGap: '1.75rem',
} as const;

export const RADII = {
  sm: '0.5rem',
  md: '0.875rem',
  lg: '1.25rem',
  xl: '1.5rem',
} as const;

export const MOTION = {
  easeOutExpo: 'cubic-bezier(0.16, 1, 0.3, 1)',
  fastMs: 140,
  normalMs: 240,
  themeShiftMs: 360,
} as const;

export const NOTEBOOK_GRID = {
  horizontalSquares: 5,
  lineColor: 'rgba(148, 175, 214, 0.15)',
  subTickColor: 'rgba(148, 175, 214, 0.055)',
  intersectionColor: 'rgba(186, 210, 245, 0.28)',
  hoverCellFill: 'rgba(245, 158, 11, 0.09)',
  hoverBorderGlow: 'rgba(245, 158, 11, 0.38)',
  trailColor: 'rgba(56, 189, 248, 0.14)',
  marginLineColor: 'rgba(244, 63, 94, 0.16)',
} as const;

export const Z_LAYERS = {
  background: 0,
  stage: 10,
  hud: 20,
  modal: 40,
  toast: 50,
} as const;
