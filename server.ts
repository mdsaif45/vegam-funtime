import express from 'express';
import http from 'http';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { WebSocketServer, WebSocket } from 'ws';
import {
  addPlayerToRoom,
  addSpectatorToRoom,
  createInitialRoom,
  ensureSoloBots,
  generateRoomCode,
  processKeystroke,
  sanitizeName,
  startMatch,
  stepArenaPhysics,
  switchPlayerTeam,
  triggerSpectatorCheer,
} from './src/game/tugEngine.ts';
import type {
  ClientWsMessage,
  CpuDifficulty,
  RoomMode,
  ServerWsMessage,
  TeamId,
  TugRoomState,
} from './src/game/types.ts';
import {
  createCommentaryLine,
  SPECTATOR_CHEERS,
  type CommentaryLine,
} from './src/central/commentary.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const MAX_ROOMS = 200;
const ROOM_TTL_MS = 1000 * 60 * 30;
const VALID_ROOM_CODE = /^[A-Z0-9-]{4,12}$/;

interface ClientSession {
  id: string;
  ws: WebSocket;
  roomCode: string | null;
  role: 'player' | 'spectator';
  name: string;
}

interface ActiveRoom {
  state: TugRoomState;
  clients: Set<ClientSession>;
  lastActivityMs: number;
  lastTickMs: number;
}

const rooms = new Map<string, ActiveRoom>();
let nextClientSeq = 1;

function createOrGetRoom(
  requestedCode?: string,
  mode: RoomMode = 'online',
  difficulty: CpuDifficulty = 'turbo'
): ActiveRoom {
  const normalized = requestedCode?.trim().toUpperCase();
  if (normalized && VALID_ROOM_CODE.test(normalized)) {
    const existing = rooms.get(normalized);
    if (existing) {
      existing.lastActivityMs = Date.now();
      return existing;
    }
    if (rooms.size >= MAX_ROOMS) {
      evictOldestRoom();
    }
    const created: ActiveRoom = {
      state: createInitialRoom(normalized, mode, difficulty),
      clients: new Set(),
      lastActivityMs: Date.now(),
      lastTickMs: Date.now(),
    };
    rooms.set(normalized, created);
    return created;
  }

  let code = generateRoomCode();
  while (rooms.has(code)) {
    code = generateRoomCode();
  }
  if (rooms.size >= MAX_ROOMS) {
    evictOldestRoom();
  }
  const created: ActiveRoom = {
    state: createInitialRoom(code, mode, difficulty),
    clients: new Set(),
    lastActivityMs: Date.now(),
    lastTickMs: Date.now(),
  };
  rooms.set(code, created);
  return created;
}

function evictOldestRoom(): void {
  let oldestKey: string | null = null;
  let oldestTime = Infinity;
  for (const [key, room] of rooms.entries()) {
    if (room.clients.size === 0 && room.lastActivityMs < oldestTime) {
      oldestTime = room.lastActivityMs;
      oldestKey = key;
    }
  }
  if (oldestKey) {
    rooms.delete(oldestKey);
  }
}

function sendJson(ws: WebSocket, msg: ServerWsMessage): void {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(msg));
  }
}

function broadcastRoomState(room: ActiveRoom): void {
  const payload = JSON.stringify({ type: 'room:state', state: room.state } satisfies ServerWsMessage);
  for (const client of room.clients) {
    if (client.ws.readyState === WebSocket.OPEN) {
      client.ws.send(payload);
    }
  }
}

function detachClientFromRoom(session: ClientSession): void {
  if (!session.roomCode) return;
  const room = rooms.get(session.roomCode);
  if (!room) {
    session.roomCode = null;
    return;
  }
  room.clients.delete(session);
  if (session.role === 'player') {
    if (room.state.phase === 'lobby') {
      room.state.players = room.state.players.filter((p) => p.id !== session.id);
    } else {
      const p = room.state.players.find((pl) => pl.id === session.id);
      if (p) p.connected = false;
    }
    // Reassign host if needed
    if (!room.state.players.some((p) => p.isHost && !p.isBot)) {
      const nextHuman = room.state.players.find((p) => !p.isBot && p.connected);
      if (nextHuman) nextHuman.isHost = true;
    }
  } else {
    room.state.spectators = room.state.spectators.filter((s) => s.id !== session.id);
  }
  session.roomCode = null;
  room.lastActivityMs = Date.now();
  broadcastRoomState(room);
}

// Authoritative 20Hz simulation loop for active rooms
setInterval(() => {
  const now = Date.now();
  for (const [code, room] of rooms.entries()) {
    if (room.clients.size === 0 && now - room.lastActivityMs > ROOM_TTL_MS) {
      rooms.delete(code);
      continue;
    }
    if (room.state.phase === 'playing') {
      const dtSec = Math.min((now - room.lastTickMs) / 1000, 0.05);
      room.lastTickMs = now;
      stepArenaPhysics(room.state, dtSec, now);
      room.state.lastEventTick = now;
      room.lastActivityMs = now;
      broadcastRoomState(room);
    } else {
      room.lastTickMs = now;
    }
  }
}, 50);

interface BikeOnlineRacer {
  id: string;
  name: string;
  bikeId: string;
  distance: number;
  x: number;
  speedMph: number;
  hijacks: number;
  kos: number;
  finishedAtSec: number | null;
}

interface BikeOnlineRoom {
  code: string;
  phase: 'lobby' | 'playing' | 'gameover';
  difficulty: 'easy' | 'medium' | 'hard';
  racers: Map<string, BikeOnlineRacer>;
  spectators: Map<string, { id: string; name: string }>;
  commentary: CommentaryLine[];
  clients: Set<ClientSession>;
  lastActivityMs: number;
}

const bikeRooms = new Map<string, BikeOnlineRoom>();

function getOrCreateBikeRoom(code: string, difficulty: 'easy' | 'medium' | 'hard' = 'medium'): BikeOnlineRoom {
  let room = bikeRooms.get(code);
  if (!room) {
    if (bikeRooms.size >= MAX_ROOMS) {
      const firstKey = bikeRooms.keys().next().value;
      if (firstKey) bikeRooms.delete(firstKey);
    }
    room = {
      code,
      phase: 'lobby',
      difficulty,
      racers: new Map(),
      spectators: new Map(),
      commentary: [],
      clients: new Set(),
      lastActivityMs: Date.now(),
    };
    bikeRooms.set(code, room);
  }
  room.lastActivityMs = Date.now();
  return room;
}

function broadcastBikeRoom(room: BikeOnlineRoom): void {
  const payload = JSON.stringify({
    type: 'bike:state',
    state: {
      code: room.code,
      phase: room.phase,
      difficulty: room.difficulty,
      racers: Array.from(room.racers.values()),
      spectators: Array.from(room.spectators.values()),
      commentary: room.commentary.slice(0, 14),
    },
  });
  for (const client of room.clients) {
    if (client.ws.readyState === WebSocket.OPEN) {
      client.ws.send(payload);
    }
  }
}

function detachClientFromBikeRoom(session: ClientSession): void {
  for (const [code, room] of bikeRooms.entries()) {
    if (room.clients.has(session)) {
      room.clients.delete(session);
      room.racers.delete(session.id);
      room.spectators.delete(session.id);
      room.lastActivityMs = Date.now();
      broadcastBikeRoom(room);
      if (room.clients.size === 0) {
        bikeRooms.delete(code);
      }
    }
  }
}

async function startServer(): Promise<void> {
  const app = express();
  app.use(express.json({ limit: '16kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, activeRooms: rooms.size + bikeRooms.size });
  });

  app.post('/api/rooms', (req, res) => {
    const mode: RoomMode = req.body?.mode === 'solo' ? 'solo' : 'online';
    const rawDiff = req.body?.difficulty;
    const difficulty: CpuDifficulty =
      rawDiff === 'chill' || rawDiff === 'turbo' || rawDiff === 'demon' ? rawDiff : 'turbo';
    const room = createOrGetRoom(undefined, mode, difficulty);
    res.status(201).json({
      code: room.state.code,
      mode: room.state.mode,
      difficulty: room.state.difficulty,
    });
  });

  app.get('/api/rooms/:code', (req, res) => {
    const code = String(req.params.code || '').trim().toUpperCase();
    if (!VALID_ROOM_CODE.test(code)) {
      res.status(400).json({ error: 'Invalid room code format.' });
      return;
    }
    const bikeRoom = bikeRooms.get(code);
    if (bikeRoom) {
      res.json({
        code: bikeRoom.code,
        gameId: 'throttle-jack',
        phase: bikeRoom.phase,
        playerCount: bikeRoom.racers.size,
        spectatorCount: bikeRoom.spectators.size,
      });
      return;
    }
    const room = rooms.get(code);
    if (!room) {
      res.status(404).json({ error: 'Room not found. Create a new room or verify the link.' });
      return;
    }
    res.json({
      code: room.state.code,
      gameId: 'tug-of-war',
      mode: room.state.mode,
      phase: room.state.phase,
      playerCount: room.state.players.length,
      spectatorCount: room.state.spectators.length,
    });
  });

  const server = http.createServer(app);
  const wss = new WebSocketServer({
    server,
    path: '/ws',
    maxPayload: 8 * 1024,
  });

  wss.on('connection', (ws) => {
    const session: ClientSession = {
      id: `cli-${Date.now().toString(36)}-${nextClientSeq++}`,
      ws,
      roomCode: null,
      role: 'player',
      name: 'Player',
    };

    ws.on('message', (raw) => {
      let msg: ClientWsMessage | Record<string, unknown>;
      try {
        msg = JSON.parse(raw.toString()) as ClientWsMessage;
      } catch {
        sendJson(ws, { type: 'room:error', message: 'Malformed message.' });
        return;
      }

      if (!msg || typeof msg.type !== 'string') return;

      // Throttle Jack online room & spectator channel
      if (msg.type.startsWith('bike:')) {
        const bMsg = msg as Record<string, unknown>;
        if (bMsg.type === 'bike:join') {
          const code = String(bMsg.roomCode || '').trim().toUpperCase();
          if (!VALID_ROOM_CODE.test(code)) return;
          detachClientFromRoom(session);
          detachClientFromBikeRoom(session);

          const rawDiff = bMsg.difficulty;
          const diff: 'easy' | 'medium' | 'hard' =
            rawDiff === 'easy' || rawDiff === 'hard' ? rawDiff : 'medium';
          const bRoom = getOrCreateBikeRoom(code, diff);
          const role = bMsg.role === 'spectator' || bRoom.racers.size >= 6 ? 'spectator' : 'player';
          const safeName = sanitizeName(
            String(bMsg.name || ''),
            role === 'spectator' ? `Watcher ${bRoom.spectators.size + 1}` : `Outlaw ${bRoom.racers.size + 1}`
          );
          session.name = safeName;
          session.role = role;
          session.roomCode = code;
          bRoom.clients.add(session);

          if (role === 'spectator') {
            bRoom.spectators.set(session.id, { id: session.id, name: safeName });
            bRoom.commentary.unshift(createCommentaryLine('spectator_join', { player: safeName }));
          } else {
            bRoom.racers.set(session.id, {
              id: session.id,
              name: safeName,
              bikeId: 'royal-bullet',
              distance: 0,
              x: 0,
              speedMph: 0,
              hijacks: 0,
              kos: 0,
              finishedAtSec: null,
            });
          }

          ws.send(
            JSON.stringify({
              type: 'bike:joined',
              clientId: session.id,
              role,
            })
          );
          broadcastBikeRoom(bRoom);
          return;
        }

        if (!session.roomCode) return;
        const bRoom = bikeRooms.get(session.roomCode);
        if (!bRoom) return;
        bRoom.lastActivityMs = Date.now();

        if (bMsg.type === 'bike:start') {
          bRoom.phase = 'playing';
          bRoom.commentary.unshift(createCommentaryLine('bike_start'));
          broadcastBikeRoom(bRoom);
        } else if (bMsg.type === 'bike:telemetry' && session.role === 'player') {
          const racer = bRoom.racers.get(session.id);
          if (racer) {
            racer.distance = Math.max(0, Math.min(4000, Number(bMsg.distance) || 0));
            racer.x = Math.max(-1, Math.min(1, Number(bMsg.x) || 0));
            racer.speedMph = Math.max(0, Math.min(260, Number(bMsg.speedMph) || 0));
            racer.hijacks = Math.max(0, Math.min(99, Number(bMsg.hijacks) || 0));
            racer.kos = Math.max(0, Math.min(99, Number(bMsg.kos) || 0));
            const bikeStr = String(bMsg.bikeId || 'royal-bullet');
            if (
              [
                'royal-bullet',
                'baja-scrambler',
                'iron-chopper',
                'viper-gt',
                'apex-phantom',
              ].includes(bikeStr)
            ) {
              racer.bikeId = bikeStr;
            }
            if (typeof bMsg.finishedAtSec === 'number') {
              racer.finishedAtSec = bMsg.finishedAtSec;
            }
            broadcastBikeRoom(bRoom);
          }
        } else if (bMsg.type === 'bike:event') {
          const evType = String(bMsg.event || '');
          const detail = sanitizeName(String(bMsg.detail || ''), '');
          if (evType === 'hijack') {
            bRoom.commentary.unshift(createCommentaryLine('bike_hijack', { player: session.name, cheer: detail || 'a superbike' }));
          } else if (evType === 'ko') {
            bRoom.commentary.unshift(createCommentaryLine('bike_ko', { player: session.name }));
          } else if (evType === 'crash') {
            bRoom.commentary.unshift(createCommentaryLine('bike_crash', { player: session.name }));
          } else if (evType === 'finish') {
            bRoom.commentary.unshift(createCommentaryLine('bike_victory', { player: session.name }));
          }
          if (bRoom.commentary.length > 16) bRoom.commentary.length = 16;
          broadcastBikeRoom(bRoom);
        } else if (bMsg.type === 'bike:cheer') {
          const cheerObj = SPECTATOR_CHEERS.find((c) => c.id === String(bMsg.cheerId || ''));
          if (cheerObj) {
            bRoom.commentary.unshift(
              createCommentaryLine('spectator_cheer', { player: session.name, cheer: cheerObj.label })
            );
            if (bRoom.commentary.length > 16) bRoom.commentary.length = 16;
            broadcastBikeRoom(bRoom);
          }
        }
        return;
      }

      const tugMsg = msg as ClientWsMessage;

      if (tugMsg.type === 'room:join') {
        const code = String(tugMsg.roomCode || '').trim().toUpperCase();
        if (!VALID_ROOM_CODE.test(code)) {
          sendJson(ws, { type: 'room:error', message: 'Room code must be 4–12 letters or digits.' });
          return;
        }
        detachClientFromRoom(session);
        detachClientFromBikeRoom(session);

        const mode: RoomMode = tugMsg.mode === 'solo' ? 'solo' : 'online';
        const diff: CpuDifficulty =
          tugMsg.difficulty === 'chill' || tugMsg.difficulty === 'turbo' || tugMsg.difficulty === 'demon'
            ? tugMsg.difficulty
            : 'turbo';

        const room = createOrGetRoom(code, mode, diff);
        if (room.state.phase === 'lobby') {
          if (tugMsg.challengeType === 'typing' || tugMsg.challengeType === 'math') {
            room.state.challengeType = tugMsg.challengeType;
          }
          if (
            tugMsg.challengeDifficulty === 'easy' ||
            tugMsg.challengeDifficulty === 'medium' ||
            tugMsg.challengeDifficulty === 'hard'
          ) {
            room.state.challengeDifficulty = tugMsg.challengeDifficulty;
          }
        }
        const safeName = sanitizeName(
          String(tugMsg.name || ''),
          tugMsg.role === 'spectator'
            ? `Watcher ${room.state.spectators.length + 1}`
            : `Player ${room.state.players.length + 1}`
        );
        session.name = safeName;

        let assignedRole: 'player' | 'spectator' = tugMsg.role === 'spectator' ? 'spectator' : 'player';

        if (assignedRole === 'player') {
          if (room.state.phase !== 'lobby' || room.state.players.length >= 6) {
            assignedRole = 'spectator';
          } else {
            const added = addPlayerToRoom(room.state, session.id, safeName);
            if (!added.ok) {
              assignedRole = 'spectator';
            }
          }
        }

        if (assignedRole === 'spectator') {
          addSpectatorToRoom(room.state, session.id, safeName);
        } else if (room.state.mode === 'solo' && !room.state.players.some((p) => p.isBot)) {
          ensureSoloBots(room.state, 1);
        }

        session.role = assignedRole;
        session.roomCode = room.state.code;
        room.clients.add(session);
        room.lastActivityMs = Date.now();

        sendJson(ws, {
          type: 'room:joined',
          clientId: session.id,
          role: assignedRole,
          state: room.state,
        });
        broadcastRoomState(room);
        return;
      }

      if (!session.roomCode) return;
      const room = rooms.get(session.roomCode);
      if (!room) return;
      room.lastActivityMs = Date.now();

      switch (tugMsg.type) {
        case 'room:switch_team': {
          if (session.role === 'player' && switchPlayerTeam(room.state, session.id)) {
            broadcastRoomState(room);
          }
          break;
        }
        case 'room:set_config': {
          if (room.state.phase !== 'lobby') break;
          if (tugMsg.mode === 'solo' || tugMsg.mode === 'online') {
            room.state.mode = tugMsg.mode;
          }
          if (tugMsg.difficulty === 'chill' || tugMsg.difficulty === 'turbo' || tugMsg.difficulty === 'demon') {
            room.state.difficulty = tugMsg.difficulty;
          }
          if (tugMsg.challengeType === 'typing' || tugMsg.challengeType === 'math') {
            room.state.challengeType = tugMsg.challengeType;
          }
          if (
            tugMsg.challengeDifficulty === 'easy' ||
            tugMsg.challengeDifficulty === 'medium' ||
            tugMsg.challengeDifficulty === 'hard'
          ) {
            room.state.challengeDifficulty = tugMsg.challengeDifficulty;
          }
          if (room.state.mode === 'solo') {
            const desiredBots = typeof tugMsg.botCount === 'number' ? tugMsg.botCount : 1;
            ensureSoloBots(room.state, desiredBots);
          }
          broadcastRoomState(room);
          break;
        }
        case 'room:add_bot': {
          if (room.state.phase !== 'lobby') break;
          const team: TeamId | undefined = tugMsg.team === 'red' || tugMsg.team === 'blue' ? tugMsg.team : undefined;
          const botIndex = room.state.players.filter((p) => p.isBot).length + 1;
          const res = addPlayerToRoom(room.state, `bot-${Date.now()}-${botIndex}`, `CPU Bot ${botIndex}`, {
            isBot: true,
            team,
          });
          if (!res.ok && res.error) {
            sendJson(ws, { type: 'room:error', message: res.error });
          } else {
            broadcastRoomState(room);
          }
          break;
        }
        case 'room:remove_bot': {
          if (room.state.phase !== 'lobby') break;
          if (tugMsg.botId) {
            room.state.players = room.state.players.filter((p) => !(p.isBot && p.id === tugMsg.botId));
          } else {
            const idx = [...room.state.players].reverse().findIndex((p) => p.isBot);
            if (idx !== -1) {
              const actualIdx = room.state.players.length - 1 - idx;
              room.state.players.splice(actualIdx, 1);
            }
          }
          broadcastRoomState(room);
          break;
        }
        case 'room:start': {
          const result = startMatch(room.state, Date.now());
          if (!result.ok) {
            sendJson(ws, { type: 'room:error', message: result.reason || 'Cannot start match yet.' });
          } else {
            room.lastTickMs = Date.now();
            broadcastRoomState(room);
          }
          break;
        }
        case 'game:keystroke': {
          if (session.role !== 'player' || typeof tugMsg.key !== 'string') break;
          const outcome = processKeystroke(room.state, session.id, tugMsg.key, Date.now());
          if (outcome) {
            sendJson(ws, { type: 'game:feedback', playerId: session.id, outcome });
            broadcastRoomState(room);
          }
          break;
        }
        case 'game:pause': {
          if (room.state.phase === 'playing') {
            room.state.phase = 'paused';
            broadcastRoomState(room);
          }
          break;
        }
        case 'game:resume': {
          if (room.state.phase === 'paused') {
            room.state.phase = 'playing';
            room.lastTickMs = Date.now();
            broadcastRoomState(room);
          }
          break;
        }
        case 'game:restart': {
          const result = startMatch(room.state, Date.now());
          if (result.ok) {
            room.lastTickMs = Date.now();
            broadcastRoomState(room);
          }
          break;
        }
        case 'spectator:cheer': {
          if (typeof tugMsg.cheerId === 'string') {
            const ok = triggerSpectatorCheer(room.state, session.name, tugMsg.cheerId);
            if (ok) broadcastRoomState(room);
          }
          break;
        }
      }
    });

    ws.on('close', () => {
      detachClientFromRoom(session);
      detachClientFromBikeRoom(session);
    });
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Vegam Funtime server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Vegam Funtime server:', err);
  process.exit(1);
});
