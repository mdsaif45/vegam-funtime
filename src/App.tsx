import { useEffect, useState } from 'react';
import { applyThemeToDocument, soundEngine } from './central';
import { LandingHub } from './components/LandingHub';
import { TugOfWarGame } from './components/TugOfWarGame';
import { generateRoomCode } from './game/tugEngine';
import type { RoomMode } from './game/types';

interface ActiveGameSession {
  gameId: 'tug-of-war';
  roomCode: string;
  mode: RoomMode;
  role: 'player' | 'spectator';
  autoStart: boolean;
}

function readInitialSessionFromUrl(): ActiveGameSession | null {
  if (typeof window === 'undefined') return null;
  const params = new URLSearchParams(window.location.search);
  const autoStart = params.get('autostart') === '1';
  const game = params.get('game');
  const rawRoom = params.get('room')?.trim().toUpperCase();
  const roleParam = params.get('role') === 'spectator' ? 'spectator' : 'player';

  if (autoStart) {
    return {
      gameId: 'tug-of-war',
      roomCode: rawRoom && /^[A-Z0-9-]{4,12}$/.test(rawRoom) ? rawRoom : generateRoomCode(),
      mode: rawRoom ? 'online' : 'solo',
      role: roleParam,
      autoStart: true,
    };
  }

  if (game === 'tug-of-war' || (rawRoom && /^[A-Z0-9-]{4,12}$/.test(rawRoom))) {
    return {
      gameId: 'tug-of-war',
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
    gameId: 'tug-of-war';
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
    return (
      <TugOfWarGame
        key={`${session.roomCode}-${session.role}`}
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
