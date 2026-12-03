export type CharacterMoveState =
  | 'idle'
  | 'ready'
  | 'pulling'
  | 'hardPull'
  | 'stumble'
  | 'winning'
  | 'losing'
  | 'victory'
  | 'defeat';

export type BuilderAnimState = 'hammering' | 'boosted';

export const CHARACTER_STATE_ANIMATIONS: Record<
  CharacterMoveState,
  {
    cssClass: string;
    leanDeg: number;
    armOffset: number;
    sweatVisible: boolean;
    dizzyVisible: boolean;
    expression: 'calm' | 'grit' | 'strain' | 'shock' | 'joy' | 'ko';
  }
> = {
  idle: {
    cssClass: 'animate-vf-athlete-idle',
    leanDeg: -4,
    armOffset: 0,
    sweatVisible: false,
    dizzyVisible: false,
    expression: 'calm',
  },
  ready: {
    cssClass: 'animate-vf-athlete-idle',
    leanDeg: -10,
    armOffset: 2,
    sweatVisible: false,
    dizzyVisible: false,
    expression: 'grit',
  },
  pulling: {
    cssClass: 'animate-vf-athlete-pull',
    leanDeg: -18,
    armOffset: -4,
    sweatVisible: true,
    dizzyVisible: false,
    expression: 'grit',
  },
  hardPull: {
    cssClass: 'animate-vf-athlete-hard-pull',
    leanDeg: -26,
    armOffset: -8,
    sweatVisible: true,
    dizzyVisible: false,
    expression: 'strain',
  },
  stumble: {
    cssClass: 'animate-vf-athlete-stumble',
    leanDeg: 14,
    armOffset: 8,
    sweatVisible: false,
    dizzyVisible: true,
    expression: 'shock',
  },
  winning: {
    cssClass: 'animate-vf-athlete-pull',
    leanDeg: -22,
    armOffset: -6,
    sweatVisible: false,
    dizzyVisible: false,
    expression: 'joy',
  },
  losing: {
    cssClass: 'animate-vf-athlete-pull',
    leanDeg: 8,
    armOffset: 5,
    sweatVisible: true,
    dizzyVisible: false,
    expression: 'strain',
  },
  victory: {
    cssClass: 'animate-vf-athlete-victory',
    leanDeg: 0,
    armOffset: -14,
    sweatVisible: false,
    dizzyVisible: false,
    expression: 'joy',
  },
  defeat: {
    cssClass: '',
    leanDeg: 38,
    armOffset: 10,
    sweatVisible: false,
    dizzyVisible: true,
    expression: 'ko',
  },
};

export const ARENA_PHYSICS = {
  winThreshold: 100,
  maxVelocity: 55,
  frictionDamping: 4.8,
  hitstopDurationSec: 0.045,
  traumaDecayPerSec: 2.8,
} as const;
