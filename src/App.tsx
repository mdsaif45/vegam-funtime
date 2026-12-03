import { useEffect, useState } from 'react';
import { applyThemeToDocument, soundEngine, type PlayableGameId } from './central';
import { LandingHub } from './components/LandingHub';
import { ThrottleJackGame } from './components/ThrottleJackGame';
import { TugOfWarGame } from './components/TugOfWarGame';
import { generateRoomCode } from './game/tugEngine';
import type { RoomMode } from './game/types';

interface ActiveGameSession {
  gameId: PlayableGameId;
  roomCode: string;
  mode: RoomMode;
  role: 'player' | 'spectator';
  autoStart: boolean;
}

function readInitialSessionFromUrl(): ActiveGameSession | null {
  if (typeof window === 'undefined') return null;
  const params = new URLSearchParams(window.location.search);
  const autoStart = params.get('autostart') === '1';
  const gameParam = params.get('game');
  const resolvedGame: PlayableGameId =
    gameParam === 'throttle-jack' ? 'throttle-jack' : 'tug-of-war';
  const rawRoom = params.get('room')?.trim().toUpperCase();
  const roleParam = params.get('role') === 'spectator' ? 'spectator' : 'player';

  if (autoStart) {
    return {
      gameId: resolvedGame,
      roomCode: rawRoom && /^[A-Z0-9-]{4,12}$/.test(rawRoom) ? rawRoom : generateRoomCode(),
      mode: rawRoom ? 'online' : 'solo',
      role: roleParam,
      autoStart: true,
    };
  }

  if (
    gameParam === 'tug-of-war' ||
    gameParam === 'throttle-jack' ||
    (rawRoom && /^[A-Z0-9-]{4,12}$/.test(rawRoom))
  ) {
    return {
      gameId: resolvedGame,
      roomCode: rawRoom && /^[A-Z0-9-]{4,12}$/.test(rawRoom) ? rawRoom : generateRoomCode(),
      mode: params.get('mode') === 'solo' ? 'solo' : 'online',
      role: roleParam,
      autoStart: false,
    };
  }

  return null;
}

export default function App() {
  const [session, setSession] = useState<ActiveGameSession | null>(() => readInitialSessionFromUrl());
  const [muted, setMuted] = useState(false);

  // Dynamically transform fonts, palette, spacing, background, and sound pack per game
  useEffect(() => {
    const themeId = session ? session.gameId : 'hub';
    applyThemeToDocument(themeId);
    soundEngine.setThemePack(themeId);

    if (!session) {
      document.body.dataset.state = 'hub';
    }
  }, [session]);

  const handleToggleMute = () => {
    const nextMuted = soundEngine.toggleMute();
    setMuted(nextMuted);
  };

  const handleOpenGame = ({
    gameId,
    mode,
    roomCode,
    role = 'player',
  }: {
    gameId: PlayableGameId;
    mode: 'online' | 'solo';
    roomCode?: string;
    role?: 'player' | 'spectator';
  }) => {
    const code = roomCode?.trim().toUpperCase() || generateRoomCode();
    const url = new URL(window.location.href);
    url.searchParams.set('game', gameId);
    url.searchParams.set('room', code);
    if (role === 'spectator') url.searchParams.set('role', 'spectator');
    else url.searchParams.delete('role');
    if (mode === 'solo') url.searchParams.set('mode', 'solo');
    else url.searchParams.delete('mode');
    window.history.replaceState({}, '', url.toString());

    setSession({
      gameId,
      roomCode: code,
      mode,
      role,
      autoStart: false,
    });
  };

  const handleExitHub = () => {
    const url = new URL(window.location.href);
    url.search = '';
    window.history.replaceState({}, '', url.toString());
    setSession(null);
  };

  if (session) {
    if (session.gameId === 'throttle-jack') {
      return (
        <ThrottleJackGame
          key={`bike-${session.roomCode}-${session.role}`}
          roomCode={session.roomCode}
          initialMode={session.mode}
          initialRole={session.role}
          autoStart={session.autoStart}
          muted={muted}
          onToggleMute={handleToggleMute}
          onExitHub={handleExitHub}
        />
      );
    }

    return (
      <TugOfWarGame
        key={`tug-${session.roomCode}-${session.role}`}
        roomCode={session.roomCode}
        initialMode={session.mode}
        initialRole={session.role}
        autoStart={session.autoStart}
        muted={muted}
        onToggleMute={handleToggleMute}
        onExitHub={handleExitHub}
      />
    );
  }

  return (
    <LandingHub
      onOpenGame={handleOpenGame}
      muted={muted}
      onToggleMute={handleToggleMute}
    />
  );
}
