export type PlayableGameId = 'tug-of-war' | 'throttle-jack';

export const GENERATED_ASSETS = {
  tugCardArt: '/src/assets/images/tug_of_war_card_art_1796326712500.jpg',
  tugArenaBackdrop: '/src/assets/images/tug_arena_backdrop_1796326713631.jpg',
  throttleJackCardArt: '/src/assets/images/throttle_jack_card_art_1796336743327.jpg',
  throttleJackBackdrop: '/src/assets/images/throttle_jack_backdrop_1796336744733.jpg',
  throttleJackPixelSky: '/src/assets/images/pixel_canyon_sky_horizon_1796339149688.jpg',
} as const;

export interface GameCatalogItem {
  id: PlayableGameId;
  title: string;
  subtitle: string;
  metaLine: string;
  description: string;
  minPlayers: number;
  maxPlayers: number;
  supportsCpu: boolean;
  supportsSpectators: boolean;
  artworkUrl: string;
  fallbackGradient: string;
  accentColor: string;
  primaryCta: string;
  soloCta: string;
}

export const GAME_CATALOG: readonly GameCatalogItem[] = [
  {
    id: 'tug-of-war',
    title: 'Tug of War: Keystroke Clash',
    subtitle: 'Typing & Math Rope Battle',
    metaLine: 'Typing & Math Blitz · Easy / Medium / Hard · 2–6 Players or Solo',
    description:
      'Out-type words or crack rapid math equations to yank the braided rope across the mud pit. Team up 3v3 online, battle CPU bots, or spectate with live commentary.',
    minPlayers: 2,
    maxPlayers: 6,
    supportsCpu: true,
    supportsSpectators: true,
    artworkUrl: GENERATED_ASSETS.tugCardArt,
    fallbackGradient: 'linear-gradient(135deg, #451A03 0%, #7F1D1D 45%, #164E63 100%)',
    accentColor: '#F59E0B',
    primaryCta: 'Play Tug of War',
    soloCta: 'Solo vs CPU',
  },
  {
    id: 'throttle-jack',
    title: 'Throttle Jack: Nitro Brawl',
    subtitle: 'Motorcycle Combat Racing',
    metaLine: 'Mid-Race Bike Hijack · Chain & Bat Combat · Online Rooms & Solo',
    description:
      'Tear down a canyon highway at 180 mph, swing chains and spiked bats to stagger rivals, and leap mid-race to hijack their faster superbikes.',
    minPlayers: 1,
    maxPlayers: 6,
    supportsCpu: true,
    supportsSpectators: true,
    artworkUrl: GENERATED_ASSETS.throttleJackCardArt,
    fallbackGradient: 'linear-gradient(135deg, #1E1B26 0%, #7C2D12 52%, #365314 100%)',
    accentColor: '#84CC16',
    primaryCta: 'Play Throttle Jack',
    soloCta: 'Quick Solo Race',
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
