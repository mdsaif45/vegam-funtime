import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Copy,
  Crosshair,
  Eye,
  Flame,
  Pause,
  Play,
  RotateCcw,
  Shield,
  Swords,
  Trophy,
  Users,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import {
  createCommentaryLine,
  pixelAtlas,
  soundEngine,
  SPECTATOR_CHEERS,
  type CommentaryLine,
} from '../central';
import {
  BIKE_TIERS,
  createInitialBikeRace,
  stepBikeRace,
  type BikeDifficulty,
  type BikeInput,
  type BikeRaceMode,
  type BikeRaceState,
  type BikeTierId,
  type BikeWeaponId,
} from '../game/bikeEngine';
import { buildShareUrl } from '../hooks/useMultiplayerRoom';
import { ThrottleJack3DCanvas, type OnlineGhostRacer } from './ThrottleJack3DCanvas';

export interface ThrottleJackGameProps {
  roomCode: string;
  initialMode: 'online' | 'solo';
  initialRole: 'player' | 'spectator';
  autoStart?: boolean;
  muted: boolean;
  onToggleMute: () => void;
  onExitHub: () => void;
}

interface BikeOnlineRoomSnapshot {
  code: string;
  phase: 'lobby' | 'playing' | 'gameover';
  difficulty: BikeDifficulty;
  racers: Array<{
    id: string;
    name: string;
    bikeId: string;
    distance: number;
    x: number;
    speedMph: number;
    hijacks: number;
    kos: number;
    finishedAtSec: number | null;
  }>;
  spectators: Array<{ id: string; name: string }>;
  commentary: CommentaryLine[];
}

function formatOrdinal(place: number): string {
  if (place === 1) return '1st';
  if (place === 2) return '2nd';
  if (place === 3) return '3rd';
  return `${place}th`;
}

export const ThrottleJackGame: React.FC<ThrottleJackGameProps> = ({
  roomCode,
  initialMode,
  initialRole,
  autoStart = false,
  muted,
  onToggleMute,
  onExitHub,
}) => {
  const [mode, setMode] = useState<'online' | 'solo'>(initialMode);
  const [raceMode, setRaceMode] = useState<BikeRaceMode>('race');
  const [role, setRole] = useState<'player' | 'spectator'>(initialRole);
  const [difficulty, setDifficulty] = useState<BikeDifficulty>('medium');
  const [playerName, setPlayerName] = useState(
    initialRole === 'spectator' ? 'Road Watcher' : 'Outlaw-1'
  );
  const [phase, setPhase] = useState<'title' | 'playing' | 'paused' | 'gameover'>(
    autoStart && initialRole === 'player' ? 'playing' : 'title'
  );
  const [renderVersion, setRenderVersion] = useState(0);
  const [copiedType, setCopiedType] = useState<'player' | 'spectator' | 'code' | null>(null);
  const [onlineState, setOnlineState] = useState<BikeOnlineRoomSnapshot | null>(null);
  const [clientId, setClientId] = useState<string | null>(null);
  const [localCommentary, setLocalCommentary] = useState<CommentaryLine[]>(() => [
    createCommentaryLine('bike_start'),
  ]);

  const weaponIcons = useMemo(
    () => ({
      bat: pixelAtlas.getWeaponIconUrl('bat'),
      hockey: pixelAtlas.getWeaponIconUrl('hockey'),
      gun: pixelAtlas.getWeaponIconUrl('gun'),
      grenade: pixelAtlas.getWeaponIconUrl('grenade'),
    }),
    []
  );

  // HUD snapshot synced at ~12Hz while 3D WebGL Canvas renders smoothly
  const [hud, setHud] = useState({
    speedMph: 84,
    distance: 0,
    finishDistance: 3000,
    placement: 6,
    bikeId: 'royal-bullet' as BikeTierId,
    weapon: 'bat' as BikeWeaponId,
    ammo: 8,
    grenades: 3,
    armor: 115,
    maxArmor: 115,
    nitro: 65,
    postJackSurge: false,
    hijacks: 0,
    kos: 0,
    stolenBikes: [] as BikeTierId[],
    elapsedSec: 0,
    canHijack: false,
  });

  const stateRef = useRef<BikeRaceState>(
    createInitialBikeRace(playerName, difficulty, Math.random, raceMode)
  );
  const ghostsRef = useRef<OnlineGhostRacer[]>([]);
  const wsRef = useRef<WebSocket | null>(null);
  const keysRef = useRef({
    accelerate: false,
    brake: false,
    left: false,
    right: false,
    nitro: false,
  });
  const queuedActionsRef = useRef({
    strikeLeft: false,
    strikeRight: false,
    strikeAuto: false,
    fireGun: false,
    throwGrenade: false,
    hijack: false,
    selectWeapon: null as BikeWeaponId | null,
  });

  useEffect(() => {
    document.body.dataset.state = phase;
  }, [phase]);

  useEffect(() => {
    if (autoStart && role === 'player') {
      const fresh = createInitialBikeRace(playerName, difficulty, Math.random, raceMode);
      fresh.phase = 'playing';
      stateRef.current = fresh;
      setPhase('playing');
      setRenderVersion((v) => v + 1);
    }
  }, [autoStart, role, playerName, difficulty, raceMode]);

  // WebSocket Online Room & Spectator Channel Sync
  useEffect(() => {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const ws = new WebSocket(`${protocol}//${window.location.host}/ws`);
    wsRef.current = ws;

    ws.onopen = () => {
      ws.send(
        JSON.stringify({
          type: 'bike:join',
          roomCode,
          name: playerName,
          role,
          difficulty,
        })
      );
    };

    ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data as string);
        if (msg.type === 'bike:joined') {
          setClientId(msg.clientId);
          if (msg.role === 'spectator') setRole('spectator');
        } else if (msg.type === 'bike:state' && msg.state) {
          setOnlineState(msg.state as BikeOnlineRoomSnapshot);
        }
      } catch {
        // Ignore malformed packets
      }
    };

    return () => {
      ws.close();
      wsRef.current = null;
    };
  }, [roomCode, role]);

  useEffect(() => {
    if (!onlineState) {
      ghostsRef.current = [];
      return;
    }
    ghostsRef.current = onlineState.racers
      .filter((r) => r.id !== clientId)
      .map((r) => ({
        id: r.id,
        name: r.name,
        bikeId: r.bikeId,
        distance: r.distance,
        x: r.x,
        speedMph: r.speedMph,
      }));
  }, [onlineState, clientId]);

  const sendWs = useCallback((payload: Record<string, unknown>) => {
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(payload));
    }
  }, []);

  const pushCommentary = useCallback((line: CommentaryLine) => {
    setLocalCommentary((prev) => [line, ...prev].slice(0, 12));
  }, []);

  const startRace = useCallback(() => {
    soundEngine.playNitroBlast();
    const fresh = createInitialBikeRace(
      playerName.trim() || 'Outlaw-1',
      difficulty,
      Math.random,
      raceMode
    );
    fresh.phase = 'playing';
    stateRef.current = fresh;
    setPhase('playing');
    setRenderVersion((v) => v + 1);
    pushCommentary(createCommentaryLine('bike_start'));
    sendWs({ type: 'bike:start' });
  }, [playerName, difficulty, raceMode, pushCommentary, sendWs]);

  const togglePause = useCallback(() => {
    setPhase((prev) => {
      if (prev === 'playing') {
        stateRef.current.phase = 'paused';
        return 'paused';
      }
      if (prev === 'paused') {
        stateRef.current.phase = 'playing';
        return 'playing';
      }
      return prev;
    });
  }, []);

  const selectWeapon = useCallback((w: BikeWeaponId) => {
    soundEngine.playUiClick();
    queuedActionsRef.current.selectWeapon = w;
    stateRef.current.player.weapon = w;
    setHud((prev) => ({ ...prev, weapon: w }));
  }, []);

  const copyLink = async (type: 'player' | 'spectator' | 'code') => {
    const text =
      type === 'code' ? roomCode : buildShareUrl(roomCode, type, 'throttle-jack');
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Ignore headless clipboard fallback
    }
    soundEngine.playUiClick();
    setCopiedType(type);
    window.setTimeout(() => setCopiedType(null), 1600);
  };

  // Keyboard bindings (Drive + Bat/Hockey/Gun + Hijack + Pause)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
        return;
      }

      if (phase === 'title' && role === 'player' && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        startRace();
        return;
      }

      if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') {
        if (phase === 'playing' || phase === 'paused') {
          e.preventDefault();
          togglePause();
        }
        return;
      }

      if (phase !== 'playing' || role !== 'player') return;

      const k = e.key.toLowerCase();
      if (k === 'w' || e.key === 'ArrowUp') keysRef.current.accelerate = true;
      if (k === 's' || e.key === 'ArrowDown') keysRef.current.brake = true;
      if (k === 'a' || e.key === 'ArrowLeft') keysRef.current.left = true;
      if (k === 'd' || e.key === 'ArrowRight') keysRef.current.right = true;
      if (e.key === 'Shift') {
        if (!keysRef.current.nitro && stateRef.current.player.nitro > 12) {
          soundEngine.playNitroBlast();
        }
        keysRef.current.nitro = true;
      }
      if (k === '1') selectWeapon('bat');
      if (k === '2') selectWeapon('hockey');
      if (k === '3') selectWeapon('gun');
      if (k === '4') selectWeapon('grenade');
      if (k === 'j' || k === 'z') {
        e.preventDefault();
        queuedActionsRef.current.strikeLeft = true;
      }
      if (k === 'l' || k === 'x') {
        e.preventDefault();
        queuedActionsRef.current.strikeRight = true;
      }
      if (e.key === ' ' || k === 'k') {
        e.preventDefault();
        queuedActionsRef.current.strikeAuto = true;
      }
      if (k === 'f' || k === 'q') {
        e.preventDefault();
        queuedActionsRef.current.fireGun = true;
      }
      if (k === 'g') {
        e.preventDefault();
        queuedActionsRef.current.throwGrenade = true;
      }
      if (k === 'e') {
        e.preventDefault();
        queuedActionsRef.current.hijack = true;
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (k === 'w' || e.key === 'ArrowUp') keysRef.current.accelerate = false;
      if (k === 's' || e.key === 'ArrowDown') keysRef.current.brake = false;
      if (k === 'a' || e.key === 'ArrowLeft') keysRef.current.left = false;
      if (k === 'd' || e.key === 'ArrowRight') keysRef.current.right = false;
      if (e.key === 'Shift') keysRef.current.nitro = false;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [phase, role, startRace, togglePause, selectWeapon]);

  // Main Simulation Step Loop
  useEffect(() => {
    if (phase !== 'playing' || role !== 'player') return;

    let rafId = 0;
    let lastTime = performance.now();
    let hudTimer = 0;
    let telemetryTimer = 0;

    const tick = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      const input: BikeInput = {
        ...keysRef.current,
        strikeLeft: queuedActionsRef.current.strikeLeft,
        strikeRight: queuedActionsRef.current.strikeRight,
        strikeAuto: queuedActionsRef.current.strikeAuto,
        fireGun: queuedActionsRef.current.fireGun,
        throwGrenade: queuedActionsRef.current.throwGrenade,
        hijack: queuedActionsRef.current.hijack,
        selectWeapon: queuedActionsRef.current.selectWeapon,
      };
      queuedActionsRef.current.strikeLeft = false;
      queuedActionsRef.current.strikeRight = false;
      queuedActionsRef.current.strikeAuto = false;
      queuedActionsRef.current.fireGun = false;
      queuedActionsRef.current.throwGrenade = false;
      queuedActionsRef.current.hijack = false;
      queuedActionsRef.current.selectWeapon = null;

      const st = stateRef.current;
      stepBikeRace(st, input, dt);

      for (const ev of st.events) {
        if (ev.type === 'shoot') {
          soundEngine.playGunshot();
        } else if (ev.type === 'explosion') {
          soundEngine.playExplosion();
        } else if (ev.type === 'pickup') {
          soundEngine.playPickup();
        } else if (ev.type === 'hit') {
          if (ev.weapon === 'hockey') soundEngine.playHockeySlap();
          else if (ev.weapon === 'gun') soundEngine.playBikePunch();
          else soundEngine.playBatCrack();
        } else if (ev.type === 'ko') {
          soundEngine.playChainWhip();
          pushCommentary(createCommentaryLine('bike_ko', { player: ev.actorName }));
          sendWs({ type: 'bike:event', event: 'ko' });
        } else if (ev.type === 'hijack') {
          soundEngine.playBikeHijack();
          pushCommentary(
            createCommentaryLine('bike_hijack', { player: ev.actorName, cheer: ev.detail })
          );
          sendWs({ type: 'bike:event', event: 'hijack', detail: ev.detail });
        } else if (ev.type === 'crash') {
          soundEngine.playBikeCrash();
          pushCommentary(createCommentaryLine('bike_crash', { player: ev.actorName }));
          sendWs({ type: 'bike:event', event: 'crash' });
        } else if (ev.type === 'boost') {
          soundEngine.playNitroBlast();
          pushCommentary(createCommentaryLine('bike_nitro', { player: ev.actorName }));
        } else if (ev.type === 'hurt') {
          soundEngine.playBikePunch();
        } else if (ev.type === 'finish') {
          if (st.placement === 1) soundEngine.playVictoryFanfare();
          else soundEngine.playDefeatSting();
          pushCommentary(createCommentaryLine('bike_victory', { player: ev.actorName }));
          sendWs({ type: 'bike:event', event: 'finish' });
          setPhase('gameover');
        }
      }

      hudTimer += dt;
      if (hudTimer >= 0.08 || st.phase === 'gameover') {
        hudTimer = 0;
        setHud({
          speedMph: Math.round(st.player.speedMph),
          distance: Math.round(st.player.distance),
          finishDistance: st.finishDistance,
          placement: st.placement,
          bikeId: st.player.bikeId,
          weapon: st.player.weapon,
          ammo: st.player.ammo,
          grenades: st.player.grenades,
          armor: Math.round(st.player.armor),
          maxArmor: st.player.maxArmor,
          nitro: Math.round(st.player.nitro),
          postJackSurge: st.player.postJackBoostTimer > 0,
          hijacks: st.player.hijacks,
          kos: st.player.kos,
          stolenBikes: [...st.player.stolenBikes],
          elapsedSec: st.elapsedSec,
          canHijack: Boolean(st.hijackCandidateId),
        });
      }

      telemetryTimer += dt;
      if (telemetryTimer >= 0.25 || st.phase === 'gameover') {
        telemetryTimer = 0;
        sendWs({
          type: 'bike:telemetry',
          bikeId: st.player.bikeId,
          distance: Math.round(st.player.distance),
          x: Number(st.player.x.toFixed(2)),
          speedMph: Math.round(st.player.speedMph),
          hijacks: st.player.hijacks,
          kos: st.player.kos,
          finishedAtSec: st.player.finishedAtSec,
        });
      }

      if (st.phase === 'playing') {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [phase, role, pushCommentary, sendWs]);

  const activeBikeSpec = BIKE_TIERS[hud.bikeId];
  const progressPct = Math.min(100, Math.round((hud.distance / hud.finishDistance) * 100));
  const combinedCommentary =
    onlineState && onlineState.commentary.length > 0
      ? onlineState.commentary
      : localCommentary;
  const latestCommentary = combinedCommentary[0];

  // Spectator Broadcast Booth View
  if (role === 'spectator') {
    const sortedRacers = [...(onlineState?.racers ?? [])].sort(
      (a, b) => b.distance - a.distance
    );
    return (
      <div className="min-h-screen w-full bg-[#0E0B12] text-stone-100 flex flex-col">
        <header className="flex items-center justify-between gap-4 px-5 py-3 border-b border-orange-950/80 bg-[#17121E]">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onExitHub}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#241D2E] hover:bg-[#31273F] text-xs font-semibold text-stone-200 cursor-pointer whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              Funzone
            </button>
            <div className="flex items-center gap-2 text-sm">
              <Eye className="w-4 h-4 text-lime-400" aria-hidden="true" />
              <span className="font-vf-display text-lg tracking-wide uppercase text-lime-400">
                Throttle Jack · Spectator Booth
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => copyLink('code')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#241D2E] text-xs font-vf-mono text-amber-300 cursor-pointer whitespace-nowrap shrink-0"
            >
              {copiedType === 'code' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              {roomCode}
            </button>
            <button
              type="button"
              onClick={onToggleMute}
              aria-label={muted ? 'Unmute audio' : 'Mute audio'}
              className="p-2 rounded-lg bg-[#241D2E] text-stone-200 hover:text-lime-400 cursor-pointer"
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-5xl flex-1 p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
          <section className="lg:col-span-7 rounded-2xl bg-[#17121E] border border-orange-950/70 p-5 flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h1 className="font-vf-display text-2xl uppercase tracking-wide text-white">
                Live Canyon Highway Radar
              </h1>
              <span className="text-xs font-vf-mono text-stone-400">
                {sortedRacers.length} Online Racers · 3,000m Track
              </span>
            </div>

            {sortedRacers.length === 0 ? (
              <p className="text-sm text-stone-400 py-8 text-center">
                Waiting for outlaw bikers to hit the asphalt in room {roomCode}...
              </p>
            ) : (
              <div className="space-y-3.5">
                {sortedRacers.map((r, idx) => {
                  const pct = Math.min(100, Math.round((r.distance / 3000) * 100));
                  const spec =
                    BIKE_TIERS[(r.bikeId as BikeTierId) || 'royal-bullet'] ??
                    BIKE_TIERS['royal-bullet'];
                  return (
                    <div key={r.id} className="rounded-xl bg-[#0E0B12] border border-stone-800 p-3.5">
                      <div className="flex items-center justify-between text-xs mb-2">
                        <div className="flex items-center gap-2 font-semibold">
                          <span className="text-lime-400 font-vf-mono">#{idx + 1}</span>
                          <span className="text-white">{r.name}</span>
                          <span className="text-stone-400">· {spec?.name || r.bikeId}</span>
                        </div>
                        <div className="font-vf-mono text-orange-400 tabular-nums">
                          {r.speedMph} mph · {r.distance}m · {r.hijacks} Jacks
                        </div>
                      </div>
                      <div className="h-2.5 w-full rounded-full bg-stone-800 overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-200"
                          style={{ width: `${pct}%`, backgroundColor: spec?.color || '#84CC16' }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="pt-3 border-t border-stone-800">
              <p className="text-xs font-semibold uppercase tracking-wider text-stone-400 mb-2.5">
                Drop Crowd Hype Cheers
              </p>
              <div className="flex flex-wrap gap-2">
                {SPECTATOR_CHEERS.map((cheer) => (
                  <button
                    key={cheer.id}
                    type="button"
                    onClick={() => {
                      soundEngine.playCheerPop();
                      sendWs({ type: 'bike:cheer', cheerId: cheer.id });
                    }}
                    className="px-3.5 py-2 rounded-lg bg-[#241D2E] hover:bg-lime-500 hover:text-stone-950 text-xs font-bold text-stone-100 transition-colors cursor-pointer"
                  >
                    {cheer.label}
                  </button>
                ))}
              </div>
            </div>
          </section>

          <aside className="lg:col-span-5 rounded-2xl bg-[#17121E] border border-orange-950/70 p-5 flex flex-col">
            <h2 className="font-vf-display text-xl uppercase tracking-wide text-orange-400 mb-3">
              Live Road Announcer
            </h2>
            <div className="flex-1 space-y-2.5 overflow-y-auto max-h-[420px]">
              {combinedCommentary.map((line) => (
                <div
                  key={line.id}
                  className="rounded-lg bg-[#0E0B12] border border-stone-800/90 p-3 text-sm text-stone-200 leading-snug"
                >
                  {line.text}
                </div>
              ))}
            </div>
          </aside>
        </main>
      </div>
    );
  }

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#120A19] text-stone-100 select-none">
      {/* Full-Viewport 3D Pixel-World Three.js Canyon Highway Arena */}
      <ThrottleJack3DCanvas
        stateRef={stateRef}
        ghostsRef={ghostsRef}
        phase={phase}
        renderVersion={renderVersion}
      />

      {/* Playing Perimeter HUD */}
      {phase !== 'title' && (
        <>
          <div className="pointer-events-none absolute top-0 left-0 right-0 z-20 flex items-center justify-between gap-3 px-4 py-2.5 bg-[#0E0B12]/90 border-b border-orange-950/70">
            {/* Left Cluster: Exit + Room Code + Placement */}
            <div className="pointer-events-auto flex items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={onExitHub}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#1F1828] hover:bg-[#2C2238] text-xs font-semibold text-stone-200 cursor-pointer whitespace-nowrap shrink-0"
              >
                <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                Funzone
              </button>
              <button
                type="button"
                onClick={() => copyLink('code')}
                className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#1F1828] hover:bg-[#2C2238] text-xs font-vf-mono text-amber-300 cursor-pointer whitespace-nowrap shrink-0"
              >
                {copiedType === 'code' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {roomCode}
              </button>
              <div className="px-3 py-1 rounded-lg bg-lime-500 text-stone-950 font-vf-display text-lg font-bold tracking-wide leading-none tabular-nums">
                {formatOrdinal(hud.placement)} <span className="text-xs font-sans font-bold">/ 6</span>
              </div>
              {hud.postJackSurge && (
                <span className="px-2.5 py-1 rounded-lg bg-orange-500 text-stone-950 font-vf-mono text-[11px] font-black uppercase tracking-wider">
                  JACK SURGE!
                </span>
              )}
            </div>

            {/* Center Cluster: Active Bike Class + Highway Distance Progress */}
            <div className="hidden md:flex flex-1 max-w-md flex-col gap-1 px-2">
              <div className="flex items-center justify-between text-[11px] font-vf-mono text-stone-300 tabular-nums">
                <span className="font-bold uppercase" style={{ color: activeBikeSpec.accent }}>
                  T{activeBikeSpec.tier} · {activeBikeSpec.name} ({activeBikeSpec.category})
                </span>
                <span>
                  {hud.distance}m / {hud.finishDistance}m
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-stone-800 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-orange-500 to-lime-400 transition-all duration-100"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>

            {/* Right Cluster: Speedometer, Armor, Nitro, Mute, Pause */}
            <div className="pointer-events-auto flex items-center gap-2.5 shrink-0">
              <div className="flex items-center gap-3 bg-[#17121E] border border-stone-800 rounded-lg px-3 py-1">
                <div className="text-right tabular-nums">
                  <div className="font-vf-display text-xl font-bold leading-none text-lime-400">
                    {hud.speedMph}
                  </div>
                  <div className="text-[10px] uppercase tracking-wider text-stone-400">MPH</div>
                </div>

                <div className="hidden sm:flex flex-col gap-1 w-24">
                  <div className="flex items-center gap-1.5 text-[10px] text-stone-300">
                    <Shield className="w-3 h-3 text-orange-400 shrink-0" aria-hidden="true" />
                    <div className="h-1.5 flex-1 rounded-full bg-stone-800 overflow-hidden">
                      <div
                        className="h-full bg-orange-500"
                        style={{ width: `${Math.round((hud.armor / hud.maxArmor) * 100)}%` }}
                      />
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 text-[10px] text-stone-300">
                    <Flame className="w-3 h-3 text-lime-400 shrink-0" aria-hidden="true" />
                    <div className="h-1.5 flex-1 rounded-full bg-stone-800 overflow-hidden">
                      <div
                        className="h-full bg-lime-400"
                        style={{ width: `${hud.nitro}%` }}
                      />
                    </div>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={onToggleMute}
                aria-label={muted ? 'Unmute audio' : 'Mute audio'}
                className="p-2 rounded-lg bg-[#1F1828] hover:bg-[#2C2238] text-stone-200 cursor-pointer"
              >
                {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={togglePause}
                aria-label="Pause race"
                className="p-2 rounded-lg bg-[#1F1828] hover:bg-[#2C2238] text-stone-200 cursor-pointer"
              >
                <Pause className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Bottom 3D Pixel Arsenal & Combat Action Dock */}
          <div className="pointer-events-none absolute bottom-0 left-0 right-0 z-20 flex flex-wrap items-center justify-between gap-2 px-4 py-2 bg-[#0E0B12]/92 border-t border-orange-950/70">
            {/* Left: Pixel-Art Weapon Switcher (Bat / Hockey / Shotgun / Molotov Frag) */}
            <div className="pointer-events-auto flex items-center gap-1.5 shrink-0">
              {(
                [
                  { id: 'bat', keyLabel: '1', name: 'Bat' },
                  { id: 'hockey', keyLabel: '2', name: 'Hockey' },
                  { id: 'gun', keyLabel: '3', name: `Gun (${hud.ammo})` },
                  { id: 'grenade', keyLabel: '4', name: `Frag (${hud.grenades})` },
                ] as const
              ).map((item) => {
                const active = hud.weapon === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => selectWeapon(item.id)}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-orange-500/25 border-orange-400 text-amber-200'
                        : 'bg-[#1A1423] border-stone-800 text-stone-400 hover:text-stone-100'
                    }`}
                  >
                    {weaponIcons[item.id] && (
                      <img
                        src={weaponIcons[item.id]}
                        alt={item.name}
                        width={22}
                        height={22}
                        style={{ imageRendering: 'pixelated' }}
                        className="shrink-0"
                      />
                    )}
                    <span className="font-vf-mono text-[10px] text-stone-400">[{item.keyLabel}]</span>
                    <span>{item.name}</span>
                  </button>
                );
              })}
            </div>

            {/* Center: Live Booth Announcer Ticker */}
            <div className="hidden 2xl:flex items-center gap-2 text-xs text-stone-200 truncate max-w-sm">
              <span className="font-vf-display uppercase tracking-wider text-orange-400 shrink-0">
                Booth:
              </span>
              <span className="truncate">{latestCommentary?.text}</span>
            </div>

            {/* Right: Instant Combat & Hijack Controls */}
            <div className="pointer-events-auto flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => {
                  queuedActionsRef.current.strikeLeft = true;
                }}
                className="px-2.5 py-1.5 rounded-lg bg-[#1F1828] hover:bg-orange-500 hover:text-stone-950 text-xs font-bold text-stone-100 cursor-pointer whitespace-nowrap"
              >
                Swing L [J]
              </button>
              <button
                type="button"
                onClick={() => {
                  queuedActionsRef.current.fireGun = true;
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-orange-500/20 border border-orange-500/60 hover:bg-orange-400 hover:text-stone-950 text-xs font-bold text-orange-300 cursor-pointer whitespace-nowrap"
              >
                <Crosshair className="w-3.5 h-3.5" aria-hidden="true" />
                Shoot [F]
              </button>
              <button
                type="button"
                onClick={() => {
                  queuedActionsRef.current.throwGrenade = true;
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-red-500/20 border border-red-500/60 hover:bg-red-500 hover:text-white text-xs font-bold text-red-300 cursor-pointer whitespace-nowrap"
              >
                <Flame className="w-3.5 h-3.5" aria-hidden="true" />
                Frag [G]
              </button>
              <button
                type="button"
                onClick={() => {
                  queuedActionsRef.current.hijack = true;
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-extrabold uppercase tracking-wide cursor-pointer whitespace-nowrap transition-colors ${
                  hud.canHijack
                    ? 'bg-lime-400 text-stone-950 shadow-lg'
                    : 'bg-[#1F1828] text-stone-400 hover:text-stone-200'
                }`}
              >
                Hijack [E]
              </button>
              <button
                type="button"
                onClick={() => {
                  queuedActionsRef.current.strikeRight = true;
                }}
                className="px-2.5 py-1.5 rounded-lg bg-[#1F1828] hover:bg-orange-500 hover:text-stone-950 text-xs font-bold text-stone-100 cursor-pointer whitespace-nowrap"
              >
                Swing R [L]
              </button>
              <button
                type="button"
                onMouseDown={() => {
                  keysRef.current.nitro = true;
                  if (stateRef.current.player.nitro > 12) soundEngine.playNitroBlast();
                }}
                onMouseUp={() => {
                  keysRef.current.nitro = false;
                }}
                onMouseLeave={() => {
                  keysRef.current.nitro = false;
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-lime-500/20 border border-lime-500/60 hover:bg-lime-400 hover:text-stone-950 text-xs font-bold text-lime-300 cursor-pointer whitespace-nowrap"
              >
                <Zap className="w-3.5 h-3.5" aria-hidden="true" />
                Nitro [Shift]
              </button>
            </div>
          </div>
        </>
      )}

      {/* Title & Room Lobby Overlay */}
      {phase === 'title' && (
        <div className="absolute inset-0 z-30 flex items-center justify-center p-4 bg-[#0E0B12]/72 overflow-y-auto">
          <div className="w-full max-w-4xl rounded-2xl bg-[#17121E]/95 border border-orange-500/40 shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between gap-3 px-6 py-3.5 border-b border-stone-800 bg-[#120D18]">
              <button
                type="button"
                onClick={onExitHub}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-300 hover:text-lime-400 cursor-pointer whitespace-nowrap"
              >
                <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                Back to Vegam Funtime
              </button>

              <div className="flex items-center gap-3">
                <span className="text-xs font-vf-mono text-amber-300">Room {roomCode}</span>
                <button
                  type="button"
                  onClick={onToggleMute}
                  aria-label={muted ? 'Unmute audio' : 'Mute audio'}
                  className="p-1.5 rounded-lg bg-[#241D2E] text-stone-200 hover:text-lime-400 cursor-pointer"
                >
                  {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="p-6 md:p-7 grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 flex flex-col justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-orange-400 mb-1">
                    3D Pixel-World Motorcycle Combat · Inspired by Jacked
                  </p>
                  <h1 className="font-vf-display text-4xl sm:text-5xl font-bold uppercase tracking-tight text-white leading-none">
                    Throttle Jack: Nitro Brawl
                  </h1>
                  <p className="mt-2 text-sm text-stone-300 leading-relaxed">
                    Start on a classic <strong className="text-emerald-300">Royal Bullet 350</strong>,
                    brawl rivals with a <strong className="text-amber-300">Bat</strong>,{' '}
                    <strong className="text-sky-300">Hockey Stick</strong>,{' '}
                    <strong className="text-orange-400">Shotgun</strong> &amp;{' '}
                    <strong className="text-red-400">Molotov Frags</strong> — then press{' '}
                    <strong className="text-lime-400">[E]</strong> mid-race to hijack faster Scramblers,
                    Heavy Choppers, Superbikes &amp; the 212 mph Jet Turbine!
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="tj-rider-name"
                      className="block text-xs font-semibold text-stone-400 mb-1"
                    >
                      Rider Handle
                    </label>
                    <input
                      id="tj-rider-name"
                      type="text"
                      value={playerName}
                      onChange={(e) => setPlayerName(e.target.value.slice(0, 16))}
                      className="w-full h-10 rounded-lg bg-[#0E0B12] border border-stone-700 px-3 text-sm text-white focus:border-lime-400 focus:outline-none"
                    />
                  </div>

                  <div>
                    <span className="block text-xs font-semibold text-stone-400 mb-1">
                      Lobby Session
                    </span>
                    <div className="grid grid-cols-2 p-1 h-10 rounded-lg bg-[#0E0B12] border border-stone-700">
                      <button
                        type="button"
                        onClick={() => setMode('solo')}
                        className={`rounded-md text-xs font-bold cursor-pointer transition-colors ${
                          mode === 'solo'
                            ? 'bg-lime-500 text-stone-950'
                            : 'text-stone-400 hover:text-white'
                        }`}
                      >
                        Solo Outlaw
                      </button>
                      <button
                        type="button"
                        onClick={() => setMode('online')}
                        className={`rounded-md text-xs font-bold cursor-pointer transition-colors ${
                          mode === 'online'
                            ? 'bg-lime-500 text-stone-950'
                            : 'text-stone-400 hover:text-white'
                        }`}
                      >
                        Online Room
                      </button>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <span className="block text-xs font-semibold text-stone-400 mb-1.5">
                      Event Type
                    </span>
                    <div className="grid grid-cols-2 gap-2">
                      {(
                        [
                          { id: 'race', label: 'Outlaw Race' },
                          { id: 'jack-it', label: 'Jack It! Brawl' },
                        ] as const
                      ).map((ev) => (
                        <button
                          key={ev.id}
                          type="button"
                          onClick={() => setRaceMode(ev.id)}
                          className={`py-2 rounded-lg text-xs font-bold uppercase tracking-wide border transition-colors cursor-pointer ${
                            raceMode === ev.id
                              ? 'bg-lime-500/20 border-lime-400 text-lime-300'
                              : 'bg-[#0E0B12] border-stone-800 text-stone-400 hover:text-stone-200'
                          }`}
                        >
                          {ev.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <span className="block text-xs font-semibold text-stone-400 mb-1.5">
                      Rival Difficulty
                    </span>
                    <div className="grid grid-cols-3 gap-1.5">
                      {(['easy', 'medium', 'hard'] as const).map((diff) => (
                        <button
                          key={diff}
                          type="button"
                          onClick={() => setDifficulty(diff)}
                          className={`py-2 rounded-lg text-xs font-bold uppercase tracking-wide border transition-colors cursor-pointer ${
                            difficulty === diff
                              ? 'bg-orange-500/20 border-orange-400 text-orange-300'
                              : 'bg-[#0E0B12] border-stone-800 text-stone-400 hover:text-stone-200'
                          }`}
                        >
                          {diff}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Controls Strip */}
                <div className="rounded-xl bg-[#0E0B12] border border-stone-800 px-4 py-2.5 text-xs text-stone-300 flex flex-wrap gap-x-4 gap-y-1">
                  <span>
                    <strong className="text-lime-400">WASD / Arrows</strong> Steer
                  </span>
                  <span>
                    <strong className="text-amber-300">1–4</strong> Bat · Hockey · Gun · Frag
                  </span>
                  <span>
                    <strong className="text-orange-400">J / L</strong> Swing ·{' '}
                    <strong className="text-orange-400">F</strong> Shoot ·{' '}
                    <strong className="text-red-400">G</strong> Frag
                  </span>
                  <span>
                    <strong className="text-lime-400">E</strong> Hijack ·{' '}
                    <strong className="text-lime-400">Shift</strong> Nitro
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <button
                    type="button"
                    data-start="true"
                    onClick={startRace}
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-lime-400 hover:bg-lime-300 text-stone-950 font-vf-display text-xl font-bold uppercase tracking-wide transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Play className="w-5 h-5 fill-current" aria-hidden="true" />
                    Start 3D Race
                  </button>

                  {mode === 'online' && (
                    <>
                      <button
                        type="button"
                        onClick={() => copyLink('player')}
                        className="inline-flex items-center gap-1.5 px-4 py-3 rounded-xl bg-[#241D2E] hover:bg-[#31273F] text-xs font-semibold text-stone-100 cursor-pointer whitespace-nowrap"
                      >
                        {copiedType === 'player' ? (
                          <Check className="w-4 h-4 text-lime-400" />
                        ) : (
                          <Copy className="w-4 h-4" />
                        )}
                        Copy Racer Link
                      </button>
                      <button
                        type="button"
                        onClick={() => copyLink('spectator')}
                        className="inline-flex items-center gap-1.5 px-4 py-3 rounded-xl bg-[#241D2E] hover:bg-[#31273F] text-xs font-semibold text-sky-300 cursor-pointer whitespace-nowrap"
                      >
                        {copiedType === 'spectator' ? (
                          <Check className="w-4 h-4 text-lime-400" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                        Spectator Link
                      </button>
                    </>
                  )}
                </div>
              </div>

              <div className="lg:col-span-5 rounded-xl bg-[#0E0B12] border border-stone-800 p-4 flex flex-col justify-between gap-3">
                <div>
                  <div className="flex items-center justify-between mb-2.5">
                    <h2 className="font-vf-display text-lg uppercase tracking-wide text-orange-400 flex items-center gap-1.5">
                      <Swords className="w-4 h-4" aria-hidden="true" />
                      5 Stealable 3D Bike Classes
                    </h2>
                    <span className="text-[11px] text-stone-400">Weaken &amp; Jack</span>
                  </div>
                  <div className="space-y-1.5">
                    {Object.values(BIKE_TIERS).map((spec) => (
                      <div
                        key={spec.id}
                        className="flex items-center justify-between rounded-lg bg-[#17121E] border border-stone-800/80 px-3 py-1.5"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            className="w-2.5 h-8 rounded-sm shrink-0"
                            style={{ backgroundColor: spec.color }}
                          />
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-white truncate">
                              T{spec.tier} · {spec.name}
                            </div>
                            <div className="text-[11px] text-stone-400 truncate">
                              {spec.category} · ARM {spec.maxArmor} · {spec.weaponName}
                            </div>
                          </div>
                        </div>
                        <span className="font-vf-mono text-xs font-semibold text-lime-400 tabular-nums shrink-0 ml-2">
                          {spec.topSpeedMph} mph
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="pt-2.5 border-t border-stone-800 flex items-center justify-between text-xs text-stone-400">
                  <span className="inline-flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-lime-400" aria-hidden="true" />
                    {onlineState?.racers.length ?? 1} in room · {onlineState?.spectators.length ?? 0}{' '}
                    watching
                  </span>
                  <span className="font-vf-mono text-stone-300">3,000m Route 66</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Paused Modal */}
      {phase === 'paused' && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#0E0B12]/78 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-[#17121E] border border-orange-500/40 p-6 text-center shadow-2xl">
            <h2 className="font-vf-display text-3xl uppercase tracking-wide text-white">
              Race Paused
            </h2>
            <p className="mt-1 text-xs text-stone-400">
              Your tires are cooling on the canyon highway.
            </p>
            <div className="mt-5 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={togglePause}
                className="w-full py-2.5 rounded-xl bg-lime-400 hover:bg-lime-300 text-stone-950 font-bold text-sm cursor-pointer"
              >
                Resume Race
              </button>
              <button
                type="button"
                onClick={startRace}
                className="w-full py-2.5 rounded-xl bg-[#241D2E] hover:bg-[#31273F] text-white font-semibold text-sm cursor-pointer"
              >
                Restart Race
              </button>
              <button
                type="button"
                onClick={onExitHub}
                className="w-full py-2.5 rounded-xl bg-transparent border border-stone-700 hover:border-stone-500 text-stone-300 font-semibold text-sm cursor-pointer"
              >
                Exit to Funzone
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Race Complete / Victory Modal */}
      {phase === 'gameover' && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#0E0B12]/85 p-4">
          <div className="w-full max-w-md rounded-2xl bg-[#17121E] border border-lime-500/45 p-6 text-center shadow-2xl">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-lime-400/15 text-lime-400">
              <Trophy className="w-6 h-6" aria-hidden="true" />
            </div>
            <p className="text-xs font-semibold uppercase tracking-wider text-orange-400">
              Canyon Sprint Complete
            </p>
            <h2 className="font-vf-display text-4xl font-bold uppercase tracking-wide text-white mt-1">
              Finished {formatOrdinal(hud.placement)} Place!
            </h2>
            <p className="mt-2 text-sm text-stone-300">{latestCommentary?.text}</p>

            <div className="mt-5 grid grid-cols-3 gap-2.5 rounded-xl bg-[#0E0B12] border border-stone-800 p-3.5 tabular-nums">
              <div>
                <div className="text-[11px] text-stone-400">Time</div>
                <div className="font-vf-display text-xl text-white">
                  {hud.elapsedSec.toFixed(1)}s
                </div>
              </div>
              <div>
                <div className="text-[11px] text-stone-400">Hijacks</div>
                <div className="font-vf-display text-xl text-lime-400">{hud.hijacks}</div>
              </div>
              <div>
                <div className="text-[11px] text-stone-400">Rival KOs</div>
                <div className="font-vf-display text-xl text-orange-400">{hud.kos}</div>
              </div>
            </div>

            <p className="mt-3 text-xs text-stone-400">
              Crossed the line riding:{' '}
              <strong className="text-lime-300">
                {activeBikeSpec.name} ({activeBikeSpec.category})
              </strong>
            </p>
            {hud.stolenBikes.length > 0 && (
              <p className="mt-1 text-[11px] text-amber-300">
                Stolen Garage: {hud.stolenBikes.map((id) => BIKE_TIERS[id].name).join(' · ')}
              </p>
            )}

            <div className="mt-5 flex items-center gap-3">
              <button
                type="button"
                data-start="true"
                onClick={startRace}
                className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-lime-400 hover:bg-lime-300 text-stone-950 font-bold text-sm cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
                Race Again
              </button>
              <button
                type="button"
                onClick={onExitHub}
                className="flex-1 py-2.5 rounded-xl bg-[#241D2E] hover:bg-[#31273F] text-white font-semibold text-sm cursor-pointer"
              >
                Back to Funzone
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
