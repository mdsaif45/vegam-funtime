import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  ClientWsMessage,
  CpuDifficulty,
  KeystrokeOutcome,
  RoomMode,
  ServerWsMessage,
  TeamId,
  TugChallengeDifficulty,
  TugChallengeType,
  TugRoomState,
} from '../game/types';

export interface UseMultiplayerRoomOptions {
  roomCode: string;
  playerName: string;
  role: 'player' | 'spectator';
  initialMode?: RoomMode;
  initialDifficulty?: CpuDifficulty;
  autoStart?: boolean;
  onFeedback?: (outcome: KeystrokeOutcome) => void;
}

export function buildShareUrl(
  roomCode: string,
  role: 'player' | 'spectator',
  gameId: 'tug-of-war' | 'throttle-jack' = 'tug-of-war'
): string {
  if (typeof window === 'undefined') return '';
  const url = new URL(window.location.href);
  url.search = '';
  url.searchParams.set('game', gameId);
  url.searchParams.set('room', roomCode);
  if (role === 'spectator') {
    url.searchParams.set('role', 'spectator');
  }
  return url.toString();
}

export function useMultiplayerRoom({
  roomCode,
  playerName,
  role,
  initialMode = 'online',
  initialDifficulty = 'turbo',
  autoStart = false,
  onFeedback,
}: UseMultiplayerRoomOptions) {
  const [roomState, setRoomState] = useState<TugRoomState | null>(null);
  const [clientId, setClientId] = useState<string | null>(null);
  const [assignedRole, setAssignedRole] = useState<'player' | 'spectator'>(role);
  const [connected, setConnected] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimerRef = useRef<number | null>(null);
  const autoStartedRef = useRef(false);
  const onFeedbackRef = useRef(onFeedback);
  onFeedbackRef.current = onFeedback;

  const latestJoinRef = useRef({
    roomCode,
    playerName,
    role,
    initialMode,
    initialDifficulty,
  });
  latestJoinRef.current = {
    roomCode,
    playerName,
    role,
    initialMode,
    initialDifficulty,
  };

  const send = useCallback((msg: ClientWsMessage) => {
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(msg));
    }
  }, []);

  useEffect(() => {
    let closedByCleanup = false;

    const connect = () => {
      if (closedByCleanup) return;
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const wsUrl = `${protocol}//${window.location.host}/ws`;
      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onopen = () => {
        if (closedByCleanup) return;
        setConnected(true);
        setError(null);
        const j = latestJoinRef.current;
        ws.send(
          JSON.stringify({
            type: 'room:join',
            roomCode: j.roomCode,
            name: j.playerName,
            role: j.role,
            mode: j.initialMode,
            difficulty: j.initialDifficulty,
          } satisfies ClientWsMessage)
        );
      };

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data) as ServerWsMessage;
          if (msg.type === 'room:joined') {
            setClientId(msg.clientId);
            setAssignedRole(msg.role);
            setRoomState(msg.state);
            setError(null);

            if (autoStart && !autoStartedRef.current && msg.state.phase === 'lobby') {
              autoStartedRef.current = true;
              ws.send(JSON.stringify({ type: 'room:start' } satisfies ClientWsMessage));
            }
          } else if (msg.type === 'room:state') {
            setRoomState(msg.state);
          } else if (msg.type === 'game:feedback') {
            onFeedbackRef.current?.(msg.outcome);
          } else if (msg.type === 'room:error') {
            setError(msg.message);
          }
        } catch {
          // Ignore malformed server payload
        }
      };

      ws.onclose = () => {
        setConnected(false);
        if (!closedByCleanup) {
          reconnectTimerRef.current = window.setTimeout(connect, 1400);
        }
      };

      ws.onerror = () => {
        ws.close();
      };
    };

    connect();

    return () => {
      closedByCleanup = true;
      if (reconnectTimerRef.current !== null) {
        window.clearTimeout(reconnectTimerRef.current);
      }
      wsRef.current?.close();
      wsRef.current = null;
    };
  }, [roomCode, role, autoStart]);

  const switchTeam = useCallback(() => send({ type: 'room:switch_team' }), [send]);
  const setConfig = useCallback(
    (cfg: {
      difficulty?: CpuDifficulty;
      mode?: RoomMode;
      botCount?: number;
      challengeType?: TugChallengeType;
      challengeDifficulty?: TugChallengeDifficulty;
    }) => send({ type: 'room:set_config', ...cfg }),
    [send]
  );
  const addBot = useCallback((team?: TeamId) => send({ type: 'room:add_bot', team }), [send]);
  const removeBot = useCallback((botId?: string) => send({ type: 'room:remove_bot', botId }), [send]);
  const startMatch = useCallback(() => {
    setError(null);
    send({ type: 'room:start' });
  }, [send]);
  const sendKeystroke = useCallback((key: string) => send({ type: 'game:keystroke', key }), [send]);
  const pauseMatch = useCallback(() => send({ type: 'game:pause' }), [send]);
  const resumeMatch = useCallback(() => send({ type: 'game:resume' }), [send]);
  const restartMatch = useCallback(() => send({ type: 'game:restart' }), [send]);
  const sendCheer = useCallback((cheerId: string) => send({ type: 'spectator:cheer', cheerId }), [send]);
  const updateName = useCallback(
    (newName: string) => {
      send({
        type: 'room:join',
        roomCode,
        name: newName,
        role: assignedRole,
        mode: roomState?.mode ?? initialMode,
        difficulty: roomState?.difficulty ?? initialDifficulty,
      });
    },
    [send, roomCode, assignedRole, roomState?.mode, roomState?.difficulty, initialMode, initialDifficulty]
  );

  return {
    roomState,
    clientId,
    assignedRole,
    connected,
    error,
    clearError: () => setError(null),
    switchTeam,
    setConfig,
    addBot,
    removeBot,
    startMatch,
    sendKeystroke,
    pauseMatch,
    resumeMatch,
    restartMatch,
    sendCheer,
    updateName,
  };
}
