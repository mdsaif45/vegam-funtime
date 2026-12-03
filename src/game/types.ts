import type { CharacterMoveState } from '../central/animations';
import type { CommentaryLine } from '../central/commentary';

export type TeamId = 'red' | 'blue';
export type RoomMode = 'solo' | 'online';
export type CpuDifficulty = 'chill' | 'turbo' | 'demon';
export type TugChallengeType = 'typing' | 'math';
export type TugChallengeDifficulty = 'easy' | 'medium' | 'hard';
export type MatchPhase = 'lobby' | 'playing' | 'paused' | 'gameover';

export interface WordPrompt {
  text: string; // Exact string user types (word in typing mode, integer answer in math mode)
  display?: string; // Equation shown in math mode, e.g. "14 × 6 ="
  isPower: boolean;
}

export interface TugPlayer {
  id: string;
  name: string;
  team: TeamId;
  isBot: boolean;
  isHost: boolean;
  connected: boolean;
  currentWord: WordPrompt;
  typedIndex: number;
  upcomingWords: WordPrompt[];
  wordsCompleted: number;
  charsTyped: number;
  typos: number;
  streak: number;
  bestStreak: number;
  wpm: number;
  totalPullForce: number;
  characterState: CharacterMoveState;
  stateUntilMs: number;
  // Internal bot timing fields (safe to serialize or ignore on client)
  nextBotCharAtMs?: number;
}

export interface Spectator {
  id: string;
  name: string;
  joinedAt: number;
}

export interface CheerEvent {
  id: string;
  spectatorName: string;
  cheerId: string;
  label: string;
  timestamp: number;
}

export interface TugRoomState {
  code: string;
  gameId: 'tug-of-war';
  mode: RoomMode;
  phase: MatchPhase;
  difficulty: CpuDifficulty;
  challengeType: TugChallengeType;
  challengeDifficulty: TugChallengeDifficulty;
  ropePos: number; // -100 (Red wins) to +100 (Blue wins)
  ropeVelocity: number;
  redPower: number;
  bluePower: number;
  winner: TeamId | null;
  startedAtMs: number | null;
  elapsedMs: number;
  leadTeam: TeamId | null;
  dangerAlerted: boolean;
  players: TugPlayer[];
  spectators: Spectator[];
  commentary: CommentaryLine[];
  recentCheers: CheerEvent[];
  lastEventTick: number;
}

export interface KeystrokeOutcome {
  correct: boolean;
  wordCompleted: boolean;
  isPowerWord: boolean;
  impulseApplied: number;
  newCommentary: CommentaryLine | null;
}

export type ClientWsMessage =
  | {
      type: 'room:join';
      roomCode: string;
      name: string;
      role: 'player' | 'spectator';
      mode?: RoomMode;
      difficulty?: CpuDifficulty;
      challengeType?: TugChallengeType;
      challengeDifficulty?: TugChallengeDifficulty;
    }
  | { type: 'room:switch_team' }
  | {
      type: 'room:set_config';
      difficulty?: CpuDifficulty;
      mode?: RoomMode;
      botCount?: number;
      challengeType?: TugChallengeType;
      challengeDifficulty?: TugChallengeDifficulty;
    }
  | { type: 'room:add_bot'; team?: TeamId }
  | { type: 'room:remove_bot'; botId?: string }
  | { type: 'room:start' }
  | { type: 'game:keystroke'; key: string }
  | { type: 'game:pause' }
  | { type: 'game:resume' }
  | { type: 'game:restart' }
  | { type: 'spectator:cheer'; cheerId: string };

export type ServerWsMessage =
  | { type: 'room:joined'; clientId: string; role: 'player' | 'spectator'; state: TugRoomState }
  | { type: 'room:state'; state: TugRoomState }
  | { type: 'game:feedback'; playerId: string; outcome: KeystrokeOutcome }
  | { type: 'room:error'; message: string };
