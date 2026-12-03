export const GENERATED_ASSETS = {
  tugCardArt: '/src/assets/images/tug_of_war_card_art_1796326712500.jpg',
  tugArenaBackdrop: '/src/assets/images/tug_arena_backdrop_1796326713631.jpg',
} as const;

export interface GameCatalogItem {
  id: 'tug-of-war';
  title: string;
  subtitle: string;
  description: string;
  minPlayers: number;
  maxPlayers: number;
  supportsCpu: boolean;
  supportsSpectators: boolean;
  artworkUrl: string;
  fallbackGradient: string;
  accentColor: string;
}

export const GAME_CATALOG: readonly GameCatalogItem[] = [
  {
    id: 'tug-of-war',
    title: 'Tug of War: Keystroke Clash',
    subtitle: 'Fast-Typing Rope Battle',
    description:
      'Out-type your rivals to yank the braided rope across the mud pit. Team up 3v3 online, challenge CPU bots, or spectate with live funny commentary.',
    minPlayers: 2,
    maxPlayers: 6,
    supportsCpu: true,
    supportsSpectators: true,
    artworkUrl: GENERATED_ASSETS.tugCardArt,
    fallbackGradient: 'linear-gradient(135deg, #451A03 0%, #7F1D1D 45%, #164E63 100%)',
    accentColor: '#F59E0B',
  },
] as const;

export const TEAM_METADATA = {
  red: {
    id: 'red' as const,
    name: 'Crimson Titans',
    shortName: 'RED',
    primary: '#EF4444',
    dark: '#7F1D1D',
    light: '#FCA5A5',
    glow: 'rgba(239, 68, 68, 0.35)',
  },
  blue: {
    id: 'blue' as const,
    name: 'Cyan Striders',
    shortName: 'BLUE',
    primary: '#06B6D4',
    dark: '#164E63',
    light: '#67E8F9',
    glow: 'rgba(6, 182, 212, 0.35)',
  },
} as const;
