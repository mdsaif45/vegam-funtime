import { ARENA_PHYSICS } from '../central/animations';
import { createCommentaryLine, SPECTATOR_CHEERS } from '../central/commentary';
import type {
  CpuDifficulty,
  KeystrokeOutcome,
  RoomMode,
  TeamId,
  TugPlayer,
  TugRoomState,
} from './types';
import { pickNextWord } from './words';

export const MAX_PLAYERS_PER_ROOM = 6;
export const MAX_PER_TEAM = 3;
export const MIN_ONLINE_PLAYERS = 2;

const CPU_PROFILES: Record<CpuDifficulty, { charsPerSec: number; typoRate: number; names: readonly string[] }> = {
  chill: {
    charsPerSec: 2.35,
    typoRate: 0.08,
    names: ['ChillBot-9', 'BreezyCPU', 'NapTypist'],
  },
  turbo: {
    charsPerSec: 3.9,
    typoRate: 0.05,
    names: ['TurboBot-X', 'ClackDroid', 'KeyViper'],
  },
  demon: {
    charsPerSec: 5.5,
    typoRate: 0.025,
    names: ['DemonKeys', 'MechTitan', 'ZeroMercy'],
  },
};

export function sanitizeName(raw: string, fallback: string): string {
  const cleaned = raw
    .replace(/[\u0000-\u001F\u007F<>]/g, '')
    .trim()
    .slice(0, 18);
  return cleaned.length > 0 ? cleaned : fallback;
}

export function generateRoomCode(rng: () => number = Math.random): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 4; i++) {
    suffix += alphabet[Math.floor(rng() * alphabet.length) % alphabet.length];
  }
  return `VF-${suffix}`;
}

export function pickBalancedTeam(players: TugPlayer[]): TeamId {
  const redCount = players.filter((p) => p.team === 'red').length;
  const blueCount = players.filter((p) => p.team === 'blue').length;
  if (redCount <= blueCount && redCount < MAX_PER_TEAM) return 'red';
  if (blueCount < MAX_PER_TEAM) return 'blue';
  return 'red';
}

export function createPlayer(
  id: string,
  name: string,
  team: TeamId,
  opts: {
    isBot?: boolean;
    isHost?: boolean;
    rng?: () => number;
    challengeType?: TugRoomState['challengeType'];
    challengeDifficulty?: TugRoomState['challengeDifficulty'];
  } = {}
): TugPlayer {
  const rng = opts.rng ?? Math.random;
  const cType = opts.challengeType ?? 'typing';
  const cDiff = opts.challengeDifficulty ?? 'medium';
  return {
    id,
    name: sanitizeName(name, opts.isBot ? 'CPU Bot' : 'Player'),
    team,
    isBot: Boolean(opts.isBot),
    isHost: Boolean(opts.isHost),
    connected: true,
    currentWord: pickNextWord(0, rng, cType, cDiff),
    typedIndex: 0,
    upcomingWords: [pickNextWord(1, rng, cType, cDiff), pickNextWord(2, rng, cType, cDiff)],
    wordsCompleted: 0,
    charsTyped: 0,
    typos: 0,
    streak: 0,
    bestStreak: 0,
    wpm: 0,
    totalPullForce: 0,
    characterState: 'idle',
    stateUntilMs: 0,
  };
}

export function createInitialRoom(
  code: string,
  mode: RoomMode = 'online',
  difficulty: CpuDifficulty = 'turbo',
  challengeType: TugRoomState['challengeType'] = 'typing',
  challengeDifficulty: TugRoomState['challengeDifficulty'] = 'medium'
): TugRoomState {
  return {
    code,
    gameId: 'tug-of-war',
    mode,
    phase: 'lobby',
    difficulty,
    challengeType,
    challengeDifficulty,
    ropePos: 0,
    ropeVelocity: 0,
    redPower: 0,
    bluePower: 0,
    winner: null,
    startedAtMs: null,
    elapsedMs: 0,
    leadTeam: null,
    dangerAlerted: false,
    players: [],
    spectators: [],
    commentary: [],
    recentCheers: [],
    lastEventTick: 0,
  };
}

export function addPlayerToRoom(
  room: TugRoomState,
  id: string,
  name: string,
  opts: { isBot?: boolean; team?: TeamId; rng?: () => number } = {}
): { ok: boolean; error?: string; player?: TugPlayer } {
  const existing = room.players.find((p) => p.id === id);
  if (existing) {
    existing.connected = true;
    existing.name = sanitizeName(name, existing.name);
    return { ok: true, player: existing };
  }

  if (room.players.length >= MAX_PLAYERS_PER_ROOM) {
    return { ok: false, error: 'Room is full (max 6 players). Join as a Spectator instead!' };
  }

  let team = opts.team ?? pickBalancedTeam(room.players);
  if (room.players.filter((p) => p.team === team).length >= MAX_PER_TEAM) {
    const other: TeamId = team === 'red' ? 'blue' : 'red';
    if (room.players.filter((p) => p.team === other).length >= MAX_PER_TEAM) {
      return { ok: false, error: 'Both teams are full.' };
    }
    team = other;
  }

  const isHost = !opts.isBot && !room.players.some((p) => p.isHost && !p.isBot);
  const player = createPlayer(id, name, team, {
    isBot: opts.isBot,
    isHost,
    rng: opts.rng,
    challengeType: room.challengeType,
    challengeDifficulty: room.challengeDifficulty,
  });
  room.players.push(player);
  return { ok: true, player };
}

export function addSpectatorToRoom(room: TugRoomState, id: string, name: string): void {
  const existing = room.spectators.find((s) => s.id === id);
  const safeName = sanitizeName(name, `Watcher ${room.spectators.length + 1}`);
  if (existing) {
    existing.name = safeName;
    return;
  }
  room.spectators.push({
    id,
    name: safeName,
    joinedAt: Date.now(),
  });
  pushCommentary(room, createCommentaryLine('spectator_join', { player: safeName }));
}

export function switchPlayerTeam(room: TugRoomState, playerId: string): boolean {
  if (room.phase !== 'lobby') return false;
  const player = room.players.find((p) => p.id === playerId);
  if (!player) return false;
  const target: TeamId = player.team === 'red' ? 'blue' : 'red';
  const targetCount = room.players.filter((p) => p.team === target).length;
  if (targetCount >= MAX_PER_TEAM) return false;
  player.team = target;
  return true;
}

export function ensureSoloBots(room: TugRoomState, botCount = 1, rng: () => number = Math.random): void {
  // Remove existing bots first
  room.players = room.players.filter((p) => !p.isBot);
  const human = room.players.find((p) => !p.isBot);
  if (human) {
    human.team = 'red';
  }
  const desired = Math.max(1, Math.min(3, botCount));
  const profile = CPU_PROFILES[room.difficulty];

  // Add opposing blue bots
  for (let i = 0; i < desired; i++) {
    const botName = profile.names[i % profile.names.length];
    addPlayerToRoom(room, `bot-blue-${i + 1}`, botName, { isBot: true, team: 'blue', rng });
  }
  // If 3v3 solo requested, also add 2 friendly red bots so team sizes are balanced!
  if (desired > 1) {
    for (let i = 1; i < desired; i++) {
      if (room.players.length < MAX_PLAYERS_PER_ROOM) {
        addPlayerToRoom(room, `bot-red-${i}`, `AllyBot-${i}`, { isBot: true, team: 'red', rng });
      }
    }
  }
}

export function canStartMatch(room: TugRoomState): { ok: boolean; reason?: string } {
  const redCount = room.players.filter((p) => p.team === 'red').length;
  const blueCount = room.players.filter((p) => p.team === 'blue').length;

  if (room.mode === 'solo') {
    if (room.players.length < 1) {
      return { ok: false, reason: 'Add at least 1 player to start.' };
    }
    return { ok: true };
  }

  if (room.players.length < MIN_ONLINE_PLAYERS) {
    return {
      ok: false,
      reason: 'Need at least 2 players (or add a CPU bot) to start an online match.',
    };
  }
  if (redCount === 0 || blueCount === 0) {
    return {
      ok: false,
      reason: 'Both Crimson Titans and Cyan Striders need at least 1 player.',
    };
  }
  return { ok: true };
}

export function startMatch(
  room: TugRoomState,
  nowMs: number = Date.now(),
  rng: () => number = Math.random
): { ok: boolean; reason?: string } {
  if (room.mode === 'solo' && room.players.filter((p) => p.team === 'blue').length === 0) {
    ensureSoloBots(room, 1, rng);
  }
  const check = canStartMatch(room);
  if (!check.ok) return check;

  room.phase = 'playing';
  room.ropePos = 0;
  room.ropeVelocity = 0;
  room.redPower = 0;
  room.bluePower = 0;
  room.winner = null;
  room.startedAtMs = nowMs;
  room.elapsedMs = 0;
  room.leadTeam = null;
  room.dangerAlerted = false;

  for (const p of room.players) {
    p.wordsCompleted = 0;
    p.charsTyped = 0;
    p.typos = 0;
    p.streak = 0;
    p.bestStreak = 0;
    p.wpm = 0;
    p.totalPullForce = 0;
    p.typedIndex = 0;
    p.currentWord = pickNextWord(0, rng, room.challengeType, room.challengeDifficulty);
    p.upcomingWords = [
      pickNextWord(1, rng, room.challengeType, room.challengeDifficulty),
      pickNextWord(2, rng, room.challengeType, room.challengeDifficulty),
    ];
    p.characterState = 'ready';
    p.stateUntilMs = nowMs + 600;
    if (p.isBot) {
      const profile = CPU_PROFILES[room.difficulty];
      const mathThinkBonus = room.challengeType === 'math' ? 1100 : 0;
      p.nextBotCharAtMs = nowMs + 1200 + mathThinkBonus + Math.round((1000 / profile.charsPerSec) * rng());
    }
  }

  pushCommentary(room, createCommentaryLine('match_start'));
  return { ok: true };
}

export function pushCommentary(room: TugRoomState, line: ReturnType<typeof createCommentaryLine>): void {
  room.commentary.unshift(line);
  if (room.commentary.length > 18) {
    room.commentary.length = 18;
  }
}

export function calculateWordPullImpulse(
  wordLength: number,
  streak: number,
  isPowerWord: boolean,
  challengeType: TugRoomState['challengeType'] = 'typing',
  challengeDifficulty: TugRoomState['challengeDifficulty'] = 'medium'
): number {
  const streakMultiplier = 1 + Math.min(streak, 10) * 0.08;
  const powerMultiplier = isPowerWord ? 1.85 : 1;
  // Math equations have shorter numeric answers (2-3 digits), so scale base heave fairly!
  const diffBonus = challengeDifficulty === 'hard' ? 1.3 : challengeDifficulty === 'medium' ? 1.12 : 1;
  const basePull = challengeType === 'math' ? 10.5 + wordLength * 1.4 : 5 + wordLength * 1.15;
  return Number((basePull * diffBonus * streakMultiplier * powerMultiplier).toFixed(2));
}

export function processKeystroke(
  room: TugRoomState,
  playerId: string,
  rawKey: string,
  nowMs: number = Date.now(),
  rng: () => number = Math.random
): KeystrokeOutcome | null {
  if (room.phase !== 'playing') return null;
  const player = room.players.find((p) => p.id === playerId);
  if (!player) return null;

  const key = rawKey.toLowerCase();
  if (room.challengeType === 'math') {
    if (key.length !== 1 || !/^[0-9-]$/.test(key)) return null;
  } else if (key.length !== 1 || !/^[a-z0-9 '-]$/.test(key)) {
    return null;
  }

  const targetChar = player.currentWord.text[player.typedIndex]?.toLowerCase();
  const dir = player.team === 'red' ? -1 : 1;
  const teamSize = Math.max(1, room.players.filter((p) => p.team === player.team).length);
  const teamScale = 1 / Math.sqrt(teamSize);

  let newCommentary = null;

  if (key === targetChar) {
    player.typedIndex += 1;
    player.charsTyped += 1;

    const elapsedMin = Math.max((room.elapsedMs || 1000) / 60000, 0.03);
    player.wpm =
      room.challengeType === 'math'
        ? Math.round((player.wordsCompleted + player.typedIndex * 0.25) / elapsedMin)
        : Math.round(player.charsTyped / 5 / elapsedMin);

    // Immediate micro-tug for crisp responsiveness
    const microImpulse = (room.challengeType === 'math' ? 2.1 : 1.45) * teamScale;
    room.ropeVelocity = clamp(
      room.ropeVelocity + dir * microImpulse,
      -ARENA_PHYSICS.maxVelocity,
      ARENA_PHYSICS.maxVelocity
    );
    player.totalPullForce += microImpulse;
    if (player.team === 'red') room.redPower += microImpulse;
    else room.bluePower += microImpulse;

    const completed = player.typedIndex >= player.currentWord.text.length;
    if (completed) {
      const wasPower = player.currentWord.isPower;
      player.wordsCompleted += 1;
      player.streak += 1;
      if (player.streak > player.bestStreak) player.bestStreak = player.streak;

      const wordImpulse =
        calculateWordPullImpulse(
          player.currentWord.text.length,
          player.streak,
          wasPower,
          room.challengeType,
          room.challengeDifficulty
        ) * teamScale;
      room.ropeVelocity = clamp(
        room.ropeVelocity + dir * wordImpulse,
        -ARENA_PHYSICS.maxVelocity,
        ARENA_PHYSICS.maxVelocity
      );
      player.totalPullForce += wordImpulse;
      if (player.team === 'red') room.redPower += wordImpulse;
      else room.bluePower += wordImpulse;

      player.characterState = wasPower || player.streak >= 3 ? 'hardPull' : 'pulling';
      player.stateUntilMs = nowMs + 650;

      // Advance word/problem queue
      const nextWord =
        player.upcomingWords.shift() ??
        pickNextWord(player.wordsCompleted, rng, room.challengeType, room.challengeDifficulty);
      player.currentWord = nextWord;
      player.upcomingWords.push(
        pickNextWord(
          player.wordsCompleted + player.upcomingWords.length + 1,
          rng,
          room.challengeType,
          room.challengeDifficulty
        )
      );
      player.typedIndex = 0;

      if (wasPower) {
        newCommentary = createCommentaryLine(
          room.challengeType === 'math' ? 'math_power' : 'power_word',
          {
            player: player.name,
            team: player.team,
          }
        );
        pushCommentary(room, newCommentary);
      } else if (player.streak === 3 || player.streak === 5 || (player.streak >= 8 && player.streak % 4 === 0)) {
        newCommentary = createCommentaryLine('word_streak', {
          player: player.name,
          team: player.team,
          streak: player.streak,
        });
        pushCommentary(room, newCommentary);
      }

      return {
        correct: true,
        wordCompleted: true,
        isPowerWord: wasPower,
        impulseApplied: wordImpulse,
        newCommentary,
      };
    }

    player.characterState = 'pulling';
    player.stateUntilMs = nowMs + 340;
    return {
      correct: true,
      wordCompleted: false,
      isPowerWord: false,
      impulseApplied: microImpulse,
      newCommentary: null,
    };
  }

  // Typo / wrong math digit stumble penalty
  player.typos += 1;
  const hadStreak = player.streak >= 2;
  player.streak = 0;
  player.characterState = 'stumble';
  player.stateUntilMs = nowMs + 560;

  const slipImpulse = 1.65 * teamScale;
  room.ropeVelocity = clamp(
    room.ropeVelocity - dir * slipImpulse,
    -ARENA_PHYSICS.maxVelocity,
    ARENA_PHYSICS.maxVelocity
  );

  if (hadStreak || player.typos % 4 === 1) {
    newCommentary = createCommentaryLine(
      room.challengeType === 'math' ? 'math_wrong' : 'typo_stumble',
      {
        player: player.name,
        team: player.team,
      }
    );
    pushCommentary(room, newCommentary);
  }

  return {
    correct: false,
    wordCompleted: false,
    isPowerWord: false,
    impulseApplied: -slipImpulse,
    newCommentary,
  };
}

export function stepArenaPhysics(
  room: TugRoomState,
  rawDtSec: number,
  nowMs: number = Date.now(),
  rng: () => number = Math.random
): void {
  if (room.phase !== 'playing') return;

  const dt = Math.min(Math.max(rawDtSec, 0), 0.05);
  room.elapsedMs += Math.round(dt * 1000);

  // Step CPU bots with realistic cadence & occasional mistakes
  const profile = CPU_PROFILES[room.difficulty];
  const mathThinkMs =
    room.challengeType === 'math'
      ? room.challengeDifficulty === 'hard'
        ? 1950
        : room.challengeDifficulty === 'medium'
          ? 1350
          : 950
      : 0;

  for (const p of room.players) {
    if (!p.isBot) continue;
    if (!p.nextBotCharAtMs) {
      p.nextBotCharAtMs = nowMs + 600 + mathThinkMs;
    }
    if (nowMs >= p.nextBotCharAtMs) {
      const targetChar = p.currentWord.text[p.typedIndex] ?? '0';
      const makeTypo = rng() < profile.typoRate;
      const wrongChar = room.challengeType === 'math' ? (targetChar === '9' ? '8' : '9') : targetChar === 'z' ? 'x' : 'z';
      const charToType = makeTypo ? wrongChar : targetChar;
      const out = processKeystroke(room, p.id, charToType, nowMs, rng);
      const jitter = 0.75 + rng() * 0.5;
      const intervalMs = (1000 / profile.charsPerSec) * jitter;
      const postSolvePause = out?.wordCompleted ? mathThinkMs : 0;
      p.nextBotCharAtMs = nowMs + Math.round(intervalMs + postSolvePause + (makeTypo ? 280 : 0));
    }
  }

  // Integrate rope velocity & apply ground friction damping
  room.ropePos += room.ropeVelocity * dt * 2.15;
  const damping = Math.exp(-ARENA_PHYSICS.frictionDamping * dt);
  room.ropeVelocity *= damping;
  if (Math.abs(room.ropeVelocity) < 0.05) {
    room.ropeVelocity = 0;
  }

  // Decay team power indicators smoothly
  room.redPower = Math.max(0, room.redPower * Math.exp(-2.2 * dt));
  room.bluePower = Math.max(0, room.bluePower * Math.exp(-2.2 * dt));

  // Lead flip commentary
  const currentLead: TeamId | null =
    room.ropePos <= -16 ? 'red' : room.ropePos >= 16 ? 'blue' : null;
  if (currentLead && room.leadTeam && currentLead !== room.leadTeam) {
    pushCommentary(room, createCommentaryLine('lead_flip', { team: currentLead }));
  }
  if (currentLead) {
    room.leadTeam = currentLead;
  }

  // Danger zone commentary at 72% pull
  if (!room.dangerAlerted && Math.abs(room.ropePos) >= 72) {
    room.dangerAlerted = true;
    const winningTeam: TeamId = room.ropePos < 0 ? 'red' : 'blue';
    pushCommentary(room, createCommentaryLine('danger_zone', { team: winningTeam }));
  } else if (room.dangerAlerted && Math.abs(room.ropePos) < 42) {
    room.dangerAlerted = false;
  }

  // Refresh idle/winning/losing character stances after action timers expire
  for (const p of room.players) {
    if (nowMs >= p.stateUntilMs) {
      const teamLeading =
        (p.team === 'red' && room.ropePos < -25) || (p.team === 'blue' && room.ropePos > 25);
      const teamLosing =
        (p.team === 'red' && room.ropePos > 25) || (p.team === 'blue' && room.ropePos < -25);
      p.characterState = teamLeading ? 'winning' : teamLosing ? 'losing' : 'ready';
    }
  }

  // Check win condition
  if (room.ropePos <= -ARENA_PHYSICS.winThreshold || room.ropePos >= ARENA_PHYSICS.winThreshold) {
    const winner: TeamId = room.ropePos <= -ARENA_PHYSICS.winThreshold ? 'red' : 'blue';
    room.ropePos = winner === 'red' ? -ARENA_PHYSICS.winThreshold : ARENA_PHYSICS.winThreshold;
    room.ropeVelocity = 0;
    room.winner = winner;
    room.phase = 'gameover';

    const mvp = [...room.players]
      .filter((p) => p.team === winner)
      .sort((a, b) => b.totalPullForce - a.totalPullForce)[0];

    for (const p of room.players) {
      p.characterState = p.team === winner ? 'victory' : 'defeat';
    }

    pushCommentary(
      room,
      createCommentaryLine('victory', {
        team: winner,
        player: mvp?.name ?? 'The Captain',
      })
    );
  }
}

export function triggerSpectatorCheer(
  room: TugRoomState,
  spectatorName: string,
  cheerId: string
): boolean {
  const cheer = SPECTATOR_CHEERS.find((c) => c.id === cheerId);
  if (!cheer) return false;

  room.recentCheers.unshift({
    id: `ch-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    spectatorName: sanitizeName(spectatorName, 'Spectator'),
    cheerId: cheer.id,
    label: cheer.short,
    timestamp: Date.now(),
  });
  if (room.recentCheers.length > 6) {
    room.recentCheers.length = 6;
  }

  pushCommentary(
    room,
    createCommentaryLine('spectator_cheer', {
      player: sanitizeName(spectatorName, 'Spectator'),
      cheer: cheer.label,
    })
  );
  return true;
}

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}
