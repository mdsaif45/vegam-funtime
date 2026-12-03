import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowLeftRight,
  Bot,
  Calculator,
  Check,
  Copy,
  Eye,
  Keyboard,
  Play,
  Share2,
  Trash2,
  Users,
} from 'lucide-react';
import { GENERATED_ASSETS, soundEngine, TEAM_METADATA, TugAthleteCharacter } from '../central';
import type {
  CpuDifficulty,
  RoomMode,
  TugChallengeDifficulty,
  TugChallengeType,
  TugRoomState,
} from '../game/types';
import { buildShareUrl } from '../hooks/useMultiplayerRoom';

export interface TugOfWarLobbyProps {
  room: TugRoomState;
  clientId: string | null;
  assignedRole: 'player' | 'spectator';
  playerName: string;
  onChangeName: (name: string) => void;
  onCommitName: (name: string) => void;
  onSetConfig: (cfg: {
    difficulty?: CpuDifficulty;
    mode?: RoomMode;
    botCount?: number;
    challengeType?: TugChallengeType;
    challengeDifficulty?: TugChallengeDifficulty;
  }) => void;
  onSwitchTeam: () => void;
  onAddBot: (team?: 'red' | 'blue') => void;
  onRemoveBot: (botId?: string) => void;
  onStartMatch: () => void;
  onExitHub: () => void;
  error: string | null;
}

export const TugOfWarLobby: React.FC<TugOfWarLobbyProps> = ({
  room,
  clientId,
  assignedRole,
  playerName,
  onChangeName,
  onCommitName,
  onSetConfig,
  onSwitchTeam,
  onAddBot,
  onRemoveBot,
  onStartMatch,
  onExitHub,
  error,
}) => {
  const [copiedType, setCopiedType] = useState<'player' | 'spectator' | null>(null);
  const [soloSize, setSoloSize] = useState<1 | 3>(1);

  const redTeam = room.players.filter((p) => p.team === 'red');
  const blueTeam = room.players.filter((p) => p.team === 'blue');
  const canStart =
    room.mode === 'solo'
      ? room.players.length >= 1
      : room.players.length >= 2 && redTeam.length >= 1 && blueTeam.length >= 1;

  // Allow Enter to start when user is not typing inside an input
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) {
        return;
      }
      if ((e.key === 'Enter' || e.key === ' ') && canStart && assignedRole === 'player') {
        e.preventDefault();
        soundEngine.playWhistle();
        onStartMatch();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [canStart, assignedRole, onStartMatch]);

  const copyLink = async (type: 'player' | 'spectator') => {
    const url = buildShareUrl(room.code, type);
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      // Clipboard fallback ignored cleanly in headless contexts
    }
    soundEngine.playUiClick();
    setCopiedType(type);
    window.setTimeout(() => setCopiedType(null), 2000);
  };

  return (
    <div className="relative min-h-screen w-full overflow-x-hidden bg-[#160F0C] text-[#FFF7ED]">
      {/* Subtle twilight arena backdrop behind lobby */}
      <div className="pointer-events-none fixed inset-0 z-0 opacity-28">
        <img
          src={GENERATED_ASSETS.tugArenaBackdrop}
          alt=""
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(22,15,12,0.72) 0%, rgba(22,15,12,0.92) 60%, #160F0C 100%)',
          }}
        />
      </div>

      <div className="relative z-10 mx-auto max-w-[1140px] px-5 py-6 md:py-8">
        {/* Compact Game Shell Top Strip (no website nav bar) */}
        <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-amber-500/20">
          <button
            type="button"
            onClick={() => {
              soundEngine.playUiClick();
              onExitHub();
            }}
            className="inline-flex items-center gap-2 text-sm font-semibold text-amber-200/90 hover:text-amber-300 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Back to Vegam Funtime</span>
          </button>

          <div className="flex items-center gap-3 text-sm">
            <span className="text-[#D6B8A3]">Room Code</span>
            <span
              data-testid="room-code-display"
              className="font-vf-mono text-base font-bold tracking-wider text-amber-300 bg-[#2A1C15] border border-amber-500/35 px-3 py-1 rounded-md"
            >
              {room.code}
            </span>
          </div>
        </div>

        {/* Title Emblem & Mode Bar */}
        <div className="mt-6 flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6">
          <div>
            <div className="flex items-center gap-2.5 text-xs font-semibold tracking-wider text-amber-400 uppercase">
              <span>{assignedRole === 'spectator' ? 'Spectator Stands' : 'Colosseum Room Lobby'}</span>
              <span aria-hidden="true">·</span>
              <span className="text-[#D6B8A3]">{room.players.length}/6 Players</span>
              <span aria-hidden="true">·</span>
              <span className="text-cyan-300">{room.spectators.length} Watching</span>
            </div>
            <h1 className="mt-1 font-vf-display text-4xl sm:text-5xl font-extrabold uppercase tracking-tight text-amber-50 leading-none">
              Tug of War: Keystroke Clash
            </h1>
            <p className="mt-2 text-sm sm:text-base text-[#D6B8A3] max-w-2xl">
              Type fast to yank the braided rope across the mud pit. Nail golden Power Words for 2x heave force.
            </p>
          </div>

          {/* Mode Toggle */}
          {assignedRole === 'player' && (
            <div className="flex items-center gap-1 p-1 rounded-lg bg-[#221712] border border-amber-500/25 shrink-0 self-start lg:self-end">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playUiClick();
                  onSetConfig({ mode: 'online' });
                }}
                className={`px-4 py-2 rounded-md text-xs sm:text-sm font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  room.mode === 'online'
                    ? 'bg-amber-400 text-stone-950'
                    : 'text-[#D6B8A3] hover:text-amber-100'
                }`}
              >
                Online Room (2–6)
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playUiClick();
                  onSetConfig({ mode: 'solo', botCount: soloSize });
                }}
                className={`px-4 py-2 rounded-md text-xs sm:text-sm font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  room.mode === 'solo'
                    ? 'bg-amber-400 text-stone-950'
                    : 'text-[#D6B8A3] hover:text-amber-100'
                }`}
              >
                Solo vs CPU
              </button>
            </div>
          )}
        </div>

        {/* Main 2-Column Lobby Grid */}
        <div className="mt-7 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Team Roster Arena Preview (8 cols) */}
          <div className="lg:col-span-8 flex flex-col gap-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Crimson Titans Roster */}
              <section
                aria-label="Crimson Titans team roster"
                className="rounded-xl bg-[#221712] border border-red-500/35 p-5"
              >
                <div className="flex items-center justify-between gap-2 pb-3 border-b border-red-500/20">
                  <div>
                    <h2 className="font-vf-display text-2xl font-extrabold uppercase tracking-wide text-red-400 leading-none">
                      {TEAM_METADATA.red.name}
                    </h2>
                    <p className="mt-1 text-xs text-[#D6B8A3] tabular-nums">
                      {redTeam.length} / 3 Pullers · Left Side
                    </p>
                  </div>
                  {assignedRole === 'player' && room.players.length < 6 && redTeam.length < 3 && (
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playUiClick();
                        onAddBot('red');
                      }}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-red-500/15 hover:bg-red-500/25 text-red-200 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Bot className="w-3.5 h-3.5" aria-hidden="true" />
                      Add CPU
                    </button>
                  )}
                </div>

                <div className="mt-4 space-y-2.5 min-h-[172px]">
                  {redTeam.length === 0 ? (
                    <p className="text-xs text-[#D6B8A3]/70 py-6 text-center">
                      Waiting for Crimson Titans...
                    </p>
                  ) : (
                    redTeam.map((p) => (
                      <div
                        key={p.id}
                        className="flex items-center justify-between gap-3 rounded-lg bg-[#1A110D] px-3 py-2 border border-red-500/15"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-9 h-9 overflow-hidden flex items-center justify-center shrink-0">
                            <TugAthleteCharacter
                              team="red"
                              state="idle"
                              isBot={p.isBot}
                              name=""
                              className="scale-[0.42] origin-center -mt-3"
                            />
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-amber-50 truncate">
                              {p.name} {p.id === clientId ? '(You)' : ''}
                            </p>
                            <p className="text-[11px] text-[#D6B8A3]">
                              {p.isBot ? `CPU · ${room.difficulty}` : p.isHost ? 'Room Host' : 'Player'}
                            </p>
                          </div>
                        </div>

                        {p.isBot && assignedRole === 'player' && (
                          <button
                            type="button"
                            onClick={() => onRemoveBot(p.id)}
                            aria-label={`Remove ${p.name}`}
                            className="p-1.5 text-stone-400 hover:text-rose-400 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </section>

              {/* Cyan Striders Roster */}
              <section
                aria-label="Cyan Striders team roster"
                className="rounded-xl bg-[#221712] border border-cyan-500/35 p-5"
              >
                <div className="flex items-center justify-between gap-2 pb-3 border-b border-cyan-500/20">
                  <div>
                    <h2 className="font-vf-display text-2xl font-extrabold uppercase tracking-wide text-cyan-400 leading-none">
                      {TEAM_METADATA.blue.name}
                    </h2>
                    <p className="mt-1 text-xs text-[#D6B8A3] tabular-nums">
                      {blueTeam.length} / 3 Pullers · Right Side
                    </p>
                  </div>
                  {assignedRole === 'player' && room.players.length < 6 && blueTeam.length < 3 && (
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playUiClick();
                        onAddBot('blue');
                      }}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-200 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Bot className="w-3.5 h-3.5" aria-hidden="true" />
                      Add CPU
                    </button>
                  )}
                </div>

                <div className="mt-4 space-y-2.5 min-h-[172px]">
                  {blueTeam.length === 0 ? (
                    <p className="text-xs text-[#D6B8A3]/70 py-6 text-center">
                      Invite a friend or add a CPU opponent
                    </p>
                  ) : (
                    blueTeam.map((p) => (
                      <div
                        key={p.id}
                        className="flex items-center justify-between gap-3 rounded-lg bg-[#1A110D] px-3 py-2 border border-cyan-500/15"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-9 h-9 overflow-hidden flex items-center justify-center shrink-0">
                            <TugAthleteCharacter
                              team="blue"
                              state="idle"
                              isBot={p.isBot}
                              name=""
                              className="scale-[0.42] origin-center -mt-3"
                            />
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-amber-50 truncate">
                              {p.name} {p.id === clientId ? '(You)' : ''}
                            </p>
                            <p className="text-[11px] text-[#D6B8A3]">
                              {p.isBot ? `CPU · ${room.difficulty}` : p.isHost ? 'Room Host' : 'Player'}
                            </p>
                          </div>
                        </div>

                        {p.isBot && assignedRole === 'player' && (
                          <button
                            type="button"
                            onClick={() => onRemoveBot(p.id)}
                            aria-label={`Remove ${p.name}`}
                            className="p-1.5 text-stone-400 hover:text-rose-400 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </section>
            </div>

            {/* Challenge Type (Typing vs Math Blitz) & Difficulty Levels */}
            <div className="rounded-xl bg-[#221712] border border-amber-500/25 p-4 flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="text-xs font-bold uppercase tracking-wider text-amber-300">
                  Challenge:
                </span>
                <div className="flex items-center gap-1 bg-[#1A110D] p-1 rounded-lg border border-amber-500/20">
                  <button
                    type="button"
                    disabled={assignedRole !== 'player'}
                    onClick={() => {
                      soundEngine.playUiClick();
                      onSetConfig({ challengeType: 'typing' });
                    }}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      room.challengeType === 'typing'
                        ? 'bg-amber-400 text-stone-950'
                        : 'text-[#D6B8A3] hover:text-amber-100'
                    }`}
                  >
                    <Keyboard className="w-3.5 h-3.5" aria-hidden="true" />
                    Fast Typing
                  </button>
                  <button
                    type="button"
                    disabled={assignedRole !== 'player'}
                    onClick={() => {
                      soundEngine.playUiClick();
                      onSetConfig({ challengeType: 'math' });
                    }}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      room.challengeType === 'math'
                        ? 'bg-amber-400 text-stone-950'
                        : 'text-[#D6B8A3] hover:text-amber-100'
                    }`}
                  >
                    <Calculator className="w-3.5 h-3.5" aria-hidden="true" />
                    Math Blitz
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <span className="text-xs font-bold uppercase tracking-wider text-amber-300">
                  Difficulty:
                </span>
                <div className="flex items-center gap-1 bg-[#1A110D] p-1 rounded-lg border border-amber-500/20">
                  {(['easy', 'medium', 'hard'] as const).map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      disabled={assignedRole !== 'player'}
                      onClick={() => {
                        soundEngine.playUiClick();
                        onSetConfig({ challengeDifficulty: lvl });
                      }}
                      className={`px-3 py-1.5 rounded-md text-xs font-bold capitalize transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        room.challengeDifficulty === lvl
                          ? 'bg-amber-400 text-stone-950'
                          : 'text-[#D6B8A3] hover:text-amber-100'
                      }`}
                    >
                      {lvl}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Team Switch + CPU Difficulty Controls */}
            <div className="rounded-xl bg-[#221712] border border-amber-500/20 p-4 flex flex-wrap items-center justify-between gap-4">
              {assignedRole === 'player' ? (
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playUiClick();
                    onSwitchTeam();
                  }}
                  className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#2E2019] hover:bg-[#3A2820] text-amber-100 text-xs font-semibold border border-amber-500/25 transition-colors cursor-pointer"
                >
                  <ArrowLeftRight className="w-3.5 h-3.5" aria-hidden="true" />
                  Switch Team
                </button>
              ) : (
                <div className="inline-flex items-center gap-2 text-xs font-semibold text-cyan-300">
                  <Eye className="w-4 h-4" aria-hidden="true" />
                  <span>You are in the Spectator Stands — live commentary unlocks when match starts!</span>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-3">
                {room.mode === 'solo' && assignedRole === 'player' && (
                  <div className="flex items-center gap-1 bg-[#1A110D] p-1 rounded-lg border border-amber-500/20">
                    {([1, 3] as const).map((sz) => (
                      <button
                        key={sz}
                        type="button"
                        onClick={() => {
                          setSoloSize(sz);
                          onSetConfig({ mode: 'solo', botCount: sz });
                        }}
                        className={`px-2.5 py-1 rounded text-xs font-semibold cursor-pointer ${
                          soloSize === sz ? 'bg-amber-400 text-stone-950' : 'text-[#D6B8A3]'
                        }`}
                      >
                        {sz}v{sz}
                      </button>
                    ))}
                  </div>
                )}

                <div className="flex items-center gap-2">
                  <span className="text-xs text-[#D6B8A3]">CPU Speed:</span>
                  <div className="flex items-center gap-1 bg-[#1A110D] p-1 rounded-lg border border-amber-500/20">
                    {(['chill', 'turbo', 'demon'] as const).map((diff) => (
                      <button
                        key={diff}
                        type="button"
                        onClick={() => {
                          soundEngine.playUiClick();
                          onSetConfig({ difficulty: diff });
                        }}
                        className={`px-2.5 py-1 rounded text-xs font-semibold capitalize transition-colors cursor-pointer ${
                          room.difficulty === diff
                            ? 'bg-amber-400 text-stone-950'
                            : 'text-[#D6B8A3] hover:text-amber-100'
                        }`}
                      >
                        {diff}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Spectators Watching Strip */}
            <div className="rounded-xl bg-[#221712] border border-amber-500/15 px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 text-[#D6B8A3]">
                <Eye className="w-4 h-4 text-cyan-400" aria-hidden="true" />
                <span className="font-semibold text-amber-100">Spectators ({room.spectators.length}):</span>
                <span>
                  {room.spectators.length === 0
                    ? 'None yet — share the spectator link for live heckling!'
                    : room.spectators.map((s) => s.name).join(', ')}
                </span>
              </div>
            </div>
          </div>

          {/* Right: Player Profile, Shareable Links & Start CTA (4 cols) */}
          <aside className="lg:col-span-4 flex flex-col gap-4">
            {/* Name input */}
            <div className="rounded-xl bg-[#221712] border border-amber-500/25 p-5">
              <label htmlFor="lobby-player-name" className="block text-xs font-semibold text-amber-300 mb-1.5">
                Your Display Name
              </label>
              <div className="flex gap-2">
                <input
                  id="lobby-player-name"
                  type="text"
                  value={playerName}
                  maxLength={18}
                  onChange={(e) => onChangeName(e.target.value)}
                  onBlur={() => onCommitName(playerName)}
                  className="flex-1 min-w-0 h-10 rounded-lg bg-[#160F0C] border border-amber-500/25 px-3 text-sm text-amber-50 focus:border-amber-400 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => onCommitName(playerName)}
                  className="px-3 h-10 rounded-lg bg-[#2E2019] hover:bg-[#3A2820] text-xs font-semibold text-amber-200 border border-amber-500/25 cursor-pointer"
                >
                  Save
                </button>
              </div>
            </div>

            {/* Shareable Room & Spectator Links */}
            <div className="rounded-xl bg-[#221712] border border-amber-500/25 p-5">
              <div className="flex items-center gap-2 text-sm font-bold text-amber-100">
                <Share2 className="w-4 h-4 text-amber-400" aria-hidden="true" />
                <span>Share Room Links</span>
              </div>
              <p className="mt-1 text-xs text-[#D6B8A3] leading-relaxed">
                Send the player link for up to 6 challengers, or the spectator link for unlimited crowd watchers.
              </p>

              <div className="mt-4 space-y-2.5">
                <button
                  type="button"
                  onClick={() => copyLink('player')}
                  className="w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-lg bg-[#1A110D] hover:bg-[#2E2019] border border-amber-500/30 text-xs font-semibold text-amber-100 transition-colors cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2">
                    <Users className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
                    {copiedType === 'player' ? 'Player Invite Link Copied!' : 'Copy Player Invite Link'}
                  </span>
                  {copiedType === 'player' ? (
                    <Check className="w-4 h-4 text-emerald-400" />
                  ) : (
                    <Copy className="w-4 h-4 text-amber-300" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => copyLink('spectator')}
                  className="w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-lg bg-[#1A110D] hover:bg-[#2E2019] border border-cyan-500/30 text-xs font-semibold text-cyan-100 transition-colors cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2">
                    <Eye className="w-3.5 h-3.5 text-cyan-400" aria-hidden="true" />
                    {copiedType === 'spectator' ? 'Spectator Link Copied!' : 'Copy Spectator Watch Link'}
                  </span>
                  {copiedType === 'spectator' ? (
                    <Check className="w-4 h-4 text-emerald-400" />
                  ) : (
                    <Copy className="w-4 h-4 text-cyan-300" />
                  )}
                </button>
              </div>
            </div>

            {/* Primary Start Action */}
            <div className="rounded-xl bg-[#221712] border border-amber-500/35 p-5">
              {error && (
                <p role="alert" className="mb-3 text-xs font-semibold text-rose-400">
                  {error}
                </p>
              )}

              {assignedRole === 'player' ? (
                <>
                  <button
                    type="button"
                    data-start="true"
                    disabled={!canStart}
                    onClick={() => {
                      soundEngine.playWhistle();
                      onStartMatch();
                    }}
                    className={`w-full h-12 rounded-xl font-vf-display text-xl font-extrabold uppercase tracking-wider inline-flex items-center justify-center gap-2 transition-all cursor-pointer ${
                      canStart
                        ? 'bg-amber-400 hover:bg-amber-300 text-stone-950 shadow-lg shadow-amber-500/15'
                        : 'bg-stone-800 text-stone-500 cursor-not-allowed'
                    }`}
                  >
                    <Play className="w-5 h-5 fill-current" aria-hidden="true" />
                    Start Match
                  </button>

                  {!canStart && (
                    <p className="mt-2.5 text-xs text-[#D6B8A3] text-center">
                      Waiting for a 2nd player — share the link above or click <strong className="text-amber-300">Add CPU</strong>!
                    </p>
                  )}
                </>
              ) : (
                <p className="text-sm font-semibold text-cyan-200 text-center">
                  Waiting for the Room Host to blow the starting whistle...
                </p>
              )}

              <p className="mt-3 text-[11px] text-[#D6B8A3]/80 text-center">
                Type words to pull · Golden words = 2x force · Esc to pause
              </p>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
};
