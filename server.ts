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

async function startServer(): Promise<void> {
  const app = express();
  app.use(express.json({ limit: '16kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, activeRooms: rooms.size });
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
    const room = rooms.get(code);
    if (!room) {
      res.status(404).json({ error: 'Room not found. Create a new room or verify the link.' });
      return;
    }
    res.json({
      code: room.state.code,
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
      let msg: ClientWsMessage;
      try {
        msg = JSON.parse(raw.toString()) as ClientWsMessage;
      } catch {
        sendJson(ws, { type: 'room:error', message: 'Malformed message.' });
        return;
      }

      if (!msg || typeof msg.type !== 'string') return;

      if (msg.type === 'room:join') {
        const code = String(msg.roomCode || '').trim().toUpperCase();
        if (!VALID_ROOM_CODE.test(code)) {
          sendJson(ws, { type: 'room:error', message: 'Room code must be 4–12 letters or digits.' });
          return;
        }
        detachClientFromRoom(session);

        const mode: RoomMode = msg.mode === 'solo' ? 'solo' : 'online';
        const diff: CpuDifficulty =
          msg.difficulty === 'chill' || msg.difficulty === 'turbo' || msg.difficulty === 'demon'
            ? msg.difficulty
            : 'turbo';

        const room = createOrGetRoom(code, mode, diff);
        const safeName = sanitizeName(
          String(msg.name || ''),
          msg.role === 'spectator'
            ? `Watcher ${room.state.spectators.length + 1}`
            : `Player ${room.state.players.length + 1}`
        );
        session.name = safeName;

        let assignedRole: 'player' | 'spectator' = msg.role === 'spectator' ? 'spectator' : 'player';

        if (assignedRole === 'player') {
          if (room.state.phase !== 'lobby' || room.state.players.length >= 6) {
            // Auto-join as spectator if match is active or full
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

      switch (msg.type) {
        case 'room:switch_team': {
          if (session.role === 'player' && switchPlayerTeam(room.state, session.id)) {
            broadcastRoomState(room);
          }
          break;
        }
        case 'room:set_config': {
          if (room.state.phase !== 'lobby') break;
          if (msg.mode === 'solo' || msg.mode === 'online') {
            room.state.mode = msg.mode;
          }
          if (msg.difficulty === 'chill' || msg.difficulty === 'turbo' || msg.difficulty === 'demon') {
            room.state.difficulty = msg.difficulty;
          }
          if (room.state.mode === 'solo') {
            const desiredBots = typeof msg.botCount === 'number' ? msg.botCount : 1;
            ensureSoloBots(room.state, desiredBots);
          }
          broadcastRoomState(room);
          break;
        }
        case 'room:add_bot': {
          if (room.state.phase !== 'lobby') break;
          const team: TeamId | undefined = msg.team === 'red' || msg.team === 'blue' ? msg.team : undefined;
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
          if (msg.botId) {
            room.state.players = room.state.players.filter((p) => !(p.isBot && p.id === msg.botId));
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
          if (session.role !== 'player' || typeof msg.key !== 'string') break;
          const outcome = processKeystroke(room.state, session.id, msg.key, Date.now());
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
          if (typeof msg.cheerId === 'string') {
            const ok = triggerSpectatorCheer(room.state, session.name, msg.cheerId);
            if (ok) broadcastRoomState(room);
          }
          break;
        }
      }
    });

    ws.on('close', () => {
      detachClientFromRoom(session);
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
