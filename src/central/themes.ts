export type ThemeId = 'hub' | 'tug-of-war' | 'throttle-jack';

export interface WorldTheme {
  id: ThemeId;
  name: string;
  tagline: string;
  soundPack: ThemeId;
  fonts: {
    display: string;
    body: string;
    mono: string;
  };
  colors: {
    bg: string;
    surface: string;
    surfaceElevated: string;
    border: string;
    text: string;
    textMuted: string;
    accent: string;
    accentSecondary: string;
    teamRed: string;
    teamRedDeep: string;
    teamBlue: string;
    teamBlueDeep: string;
    danger: string;
    success: string;
    powerGold: string;
  };
  gradients: {
    heroScrim: string;
    cardOverlay: string;
    ctaPrimary: string;
    arenaFloor: string;
    dangerZone: string;
  };
  spacing: {
    sectionGap: string;
    cardRadius: string;
  };
}

export const THEME_REGISTRY: Record<ThemeId, WorldTheme> = {
  hub: {
    id: 'hub',
    name: 'Vegam Funtime',
    tagline: 'Can you win?',
    soundPack: 'hub',
    fonts: {
      display: "'Bricolage Grotesque', system-ui, sans-serif",
      body: "'Plus Jakarta Sans', system-ui, sans-serif",
      mono: "'JetBrains Mono', ui-monospace, monospace",
    },
    colors: {
      bg: '#0B1017',
      surface: '#111824',
      surfaceElevated: '#172131',
      border: 'rgba(148, 163, 184, 0.16)',
      text: '#F8FAFC',
      textMuted: '#94A3B8',
      accent: '#F59E0B',
      accentSecondary: '#38BDF8',
      teamRed: '#EF4444',
      teamRedDeep: '#991B1B',
      teamBlue: '#06B6D4',
      teamBlueDeep: '#155E75',
      danger: '#F43F5E',
      success: '#10B981',
      powerGold: '#FBBF24',
    },
    gradients: {
      heroScrim: 'linear-gradient(180deg, rgba(11,16,23,0.12) 0%, rgba(11,16,23,0.78) 100%)',
      cardOverlay: 'linear-gradient(180deg, rgba(11,16,23,0.08) 0%, rgba(11,16,23,0.88) 100%)',
      ctaPrimary: 'linear-gradient(135deg, #F59E0B 0%, #D97706 100%)',
      arenaFloor: 'linear-gradient(180deg, #111824 0%, #0B1017 100%)',
      dangerZone: 'linear-gradient(90deg, rgba(244,63,94,0.22) 0%, rgba(244,63,94,0) 100%)',
    },
    spacing: {
      sectionGap: '3.25rem',
      cardRadius: '1.25rem',
    },
  },
  'tug-of-war': {
    id: 'tug-of-war',
    name: 'Tug of War: Keystroke Clash',
    tagline: 'Type fast or solve math. Pull hard. Drop them in the mud.',
    soundPack: 'tug-of-war',
    fonts: {
      display: "'Barlow Condensed', system-ui, sans-serif",
      body: "'DM Sans', system-ui, sans-serif",
      mono: "'JetBrains Mono', ui-monospace, monospace",
    },
    colors: {
      bg: '#160F0C',
      surface: '#221712',
      surfaceElevated: '#2E2019',
      border: 'rgba(245, 158, 11, 0.22)',
      text: '#FFF7ED',
      textMuted: '#D6B8A3',
      accent: '#F59E0B',
      accentSecondary: '#06B6D4',
      teamRed: '#EF4444',
      teamRedDeep: '#991B1B',
      teamBlue: '#06B6D4',
      teamBlueDeep: '#155E75',
      danger: '#EF4444',
      success: '#22C55E',
      powerGold: '#FACC15',
    },
    gradients: {
      heroScrim: 'linear-gradient(180deg, rgba(22,15,12,0.52) 0%, rgba(22,15,12,0.92) 100%)',
      cardOverlay: 'linear-gradient(180deg, rgba(22,15,12,0.18) 0%, rgba(22,15,12,0.94) 100%)',
      ctaPrimary: 'linear-gradient(135deg, #EF4444 0%, #DC2626 100%)',
      arenaFloor: 'linear-gradient(180deg, #5C3220 0%, #361C12 58%, #1C0F0A 100%)',
      dangerZone: 'linear-gradient(90deg, rgba(239,68,68,0.28) 0%, rgba(6,182,212,0.28) 100%)',
    },
    spacing: {
      sectionGap: '1.25rem',
      cardRadius: '0.875rem',
    },
  },
  'throttle-jack': {
    id: 'throttle-jack',
    name: 'Throttle Jack: Nitro Brawl',
    tagline: 'Brawl at 180 mph. Hijack faster bikes mid-race. Own the canyon.',
    soundPack: 'throttle-jack',
    fonts: {
      display: "'Antonio', 'Barlow Condensed', system-ui, sans-serif",
      body: "'DM Sans', system-ui, sans-serif",
      mono: "'JetBrains Mono', ui-monospace, monospace",
    },
    colors: {
      bg: '#0E0B12',
      surface: '#191421',
      surfaceElevated: '#241D30',
      border: 'rgba(132, 204, 22, 0.24)',
      text: '#F8FAFC',
      textMuted: '#C4B5C8',
      accent: '#84CC16',
      accentSecondary: '#F97316',
      teamRed: '#F97316',
      teamRedDeep: '#9A3412',
      teamBlue: '#84CC16',
      teamBlueDeep: '#3F6212',
      danger: '#EF4444',
      success: '#84CC16',
      powerGold: '#FACC15',
    },
    gradients: {
      heroScrim: 'linear-gradient(180deg, rgba(14,11,18,0.45) 0%, rgba(14,11,18,0.94) 100%)',
      cardOverlay: 'linear-gradient(180deg, rgba(14,11,18,0.12) 0%, rgba(14,11,18,0.95) 100%)',
      ctaPrimary: 'linear-gradient(135deg, #84CC16 0%, #65A30D 100%)',
      arenaFloor: 'linear-gradient(180deg, #1E1B26 0%, #110E17 100%)',
      dangerZone: 'linear-gradient(90deg, rgba(249,115,22,0.3) 0%, rgba(132,204,22,0.3) 100%)',
    },
    spacing: {
      sectionGap: '1rem',
      cardRadius: '0.75rem',
    },
  },
};

export function applyThemeToDocument(themeId: ThemeId): WorldTheme {
  const theme = THEME_REGISTRY[themeId];
  if (typeof document !== 'undefined') {
    const root = document.documentElement;
    root.style.setProperty('--vf-bg', theme.colors.bg);
    root.style.setProperty('--vf-surface', theme.colors.surface);
    root.style.setProperty('--vf-surface-elevated', theme.colors.surfaceElevated);
    root.style.setProperty('--vf-border', theme.colors.border);
    root.style.setProperty('--vf-text', theme.colors.text);
    root.style.setProperty('--vf-text-muted', theme.colors.textMuted);
    root.style.setProperty('--vf-accent', theme.colors.accent);
    root.style.setProperty('--vf-accent-secondary', theme.colors.accentSecondary);
    root.style.setProperty('--vf-font-display', theme.fonts.display);
    root.style.setProperty('--vf-font-body', theme.fonts.body);
    root.style.setProperty('--vf-font-mono', theme.fonts.mono);
    root.style.setProperty('--vf-section-gap', theme.spacing.sectionGap);
    root.style.setProperty('--vf-card-radius', theme.spacing.cardRadius);
    document.body.dataset.theme = theme.id;
  }
  return theme;
}
