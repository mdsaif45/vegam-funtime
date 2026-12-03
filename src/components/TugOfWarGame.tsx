import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Copy,
  Eye,
  Flame,
  Megaphone,
  Pause,
  Play,
  RotateCcw,
  Trophy,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import {
  soundEngine,
  SPECTATOR_CHEERS,
  TEAM_METADATA,
} from '../central';
import type { CpuDifficulty, KeystrokeOutcome, RoomMode } from '../game/types';
import { buildShareUrl, useMultiplayerRoom } from '../hooks/useMultiplayerRoom';
import { TugOfWarLobby } from './TugOfWarLobby';
import { TugOfWarStage } from './TugOfWarStage';

export interface TugOfWarGameProps {
  roomCode: string;
  initialMode: RoomMode;
  initialRole: 'player' | 'spectator';
  initialDifficulty?: CpuDifficulty;
  autoStart?: boolean;
  muted: boolean;
  onToggleMute: () => void;
  onExitHub: () => void;
}

export const TugOfWarGame: React.FC<TugOfWarGameProps> = ({
  roomCode,
  initialMode,
  initialRole,
  initialDifficulty = 'turbo',
  autoStart = false,
  muted,
  onToggleMute,
  onExitHub,
}) => {
  const [playerName, setPlayerName] = useState(() =>
    initialRole === 'spectator'
      ? `Watcher-${Math.floor(10 + Math.random() * 89)}`
      : `Striker-${Math.floor(10 + Math.random() * 89)}`
  );
  const [wordShakeSeq, setWordShakeSeq] = useState(0);
  const [stageShake, setStageShake] = useState(false);
  const [copiedQuick, setCopiedQuick] = useState(false);
  const [burstTrigger, setBurstTrigger] = useState<{
    seq: number;
    team: 'red' | 'blue';
    power: boolean;
    typo: boolean;
  }>({ seq: 0, team: 'red', power: false, typo: false });

  const mobileInputRef = useRef<HTMLInputElement | null>(null);
  const prevPhaseRef = useRef<string | null>(null);
  const myTeamRef = useRef<'red' | 'blue'>('red');

  const handleFeedback = useCallback((outcome: KeystrokeOutcome) => {
    if (outcome.correct) {
      if (outcome.wordCompleted) {
        soundEngine.playWordHeave(outcome.isPowerWord);
        setBurstTrigger((prev) => ({
          seq: prev.seq + 1,
          team: myTeamRef.current,
          power: outcome.isPowerWord,
          typo: false,
        }));
        setStageShake(true);
        window.setTimeout(() => setStageShake(false), outcome.isPowerWord ? 240 : 140);
      } else {
        soundEngine.playKeyHit(outcome.impulseApplied > 2 ? 4 : 1);
      }
    } else {
      soundEngine.playTypoStumble();
      setWordShakeSeq((s) => s + 1);
      setBurstTrigger((prev) => ({
        seq: prev.seq + 1,
        team: myTeamRef.current,
        power: false,
        typo: true,
      }));
    }
  }, []);

  const {
    roomState,
    clientId,
    assignedRole,
    error,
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
  } = useMultiplayerRoom({
    roomCode,
    playerName,
    role: initialRole,
    initialMode,
    initialDifficulty,
    autoStart,
    onFeedback: handleFeedback,
  });

  const me = roomState?.players.find((p) => p.id === clientId) ?? null;
  if (me) {
    myTeamRef.current = me.team;
  }

  // Sync game state machine to document.body.dataset.state & play phase SFX
  useEffect(() => {
    const phase = roomState?.phase ?? 'lobby';
    const bodyState = phase === 'lobby' ? 'title' : phase;
    document.body.dataset.state = bodyState;

    if (prevPhaseRef.current && prevPhaseRef.current !== phase) {
      if (phase === 'playing' && prevPhaseRef.current === 'lobby') {
        soundEngine.playWhistle();
        if (document.activeElement instanceof HTMLElement) {
          document.activeElement.blur();
        }
      } else if (phase === 'gameover') {
        const won = me ? roomState?.winner === me.team : true;
        if (won) soundEngine.playVictoryFanfare();
        else soundEngine.playDefeatSting();
      }
    }
    prevPhaseRef.current = phase;
  }, [roomState?.phase, roomState?.winner, me]);

  // Global keyboard listener during active gameplay
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!roomState) return;

      if (e.key === 'Escape') {
        if (roomState.phase === 'playing') {
          e.preventDefault();
          pauseMatch();
        } else if (roomState.phase === 'paused') {
          e.preventDefault();
          resumeMatch();
        }
        return;
      }

      if (roomState.phase !== 'playing') return;
      if (assignedRole !== 'player') {
        if (e.key.toLowerCase() === 'm') {
          onToggleMute();
        }
        return;
      }

      // Avoid hijacking browser shortcuts
      if (e.ctrlKey || e.metaKey || e.altKey) return;

      if (e.key.length === 1 && /^[a-zA-Z0-9 '-]$/.test(e.key)) {
        e.preventDefault();
        sendKeystroke(e.key);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [roomState, assignedRole, pauseMatch, resumeMatch, sendKeystroke, onToggleMute]);

  const copyQuickShare = async () => {
    if (!roomState) return;
    try {
      await navigator.clipboard.writeText(buildShareUrl(roomState.code, 'spectator'));
    } catch {
      // ignore
    }
    soundEngine.playUiClick();
    setCopiedQuick(true);
    window.setTimeout(() => setCopiedQuick(false), 1800);
  };

  if (!roomState) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#160F0C] text-amber-100">
        <div className="text-center">
          <p className="font-vf-display text-3xl font-extrabold uppercase tracking-wide text-amber-300">
            Entering Arena...
          </p>
          <p className="mt-2 text-sm text-[#D6B8A3]">Connecting to Room {roomCode}</p>
        </div>
      </div>
    );
  }

  if (roomState.phase === 'lobby') {
    return (
      <TugOfWarLobby
        room={roomState}
        clientId={clientId}
        assignedRole={assignedRole}
        playerName={playerName}
        onChangeName={setPlayerName}
        onCommitName={updateName}
        onSetConfig={setConfig}
        onSwitchTeam={switchTeam}
        onAddBot={addBot}
        onRemoveBot={removeBot}
        onStartMatch={startMatch}
        onExitHub={onExitHub}
        error={error}
      />
    );
  }

  const ropePctFromLeft = Math.max(0, Math.min(100, ((roomState.ropePos + 100) / 200) * 100));
  const elapsedSec = Math.floor(roomState.elapsedMs / 1000);
  const timerStr = `${Math.floor(elapsedSec / 60)}:${String(elapsedSec % 60).padStart(2, '0')}`;
  const accuracy = me
    ? me.charsTyped + me.typos > 0
      ? Math.round((me.charsTyped / (me.charsTyped + me.typos)) * 100)
      : 100
    : 100;

  const sortedPlayers = [...roomState.players].sort((a, b) => b.totalPullForce - a.totalPullForce);
  const mvp = sortedPlayers[0];
  const latestCommentary = roomState.commentary[0];

  return (
    <div className="relative min-h-screen w-full bg-[#160F0C] text-[#FFF7ED] flex flex-col">
      {/* Compact Game Shell Top Perimeter HUD (no website chrome) */}
      <div className="mx-auto w-full max-w-[1200px] px-4 sm:px-6 pt-4 pb-3 flex flex-wrap items-center justify-between gap-3">
        {/* Left HUD Cluster */}
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              soundEngine.playUiClick();
              onExitHub();
            }}
            aria-label="Exit to Vegam Funtime"
            className="h-9 px-3 rounded-lg bg-[#221712] hover:bg-[#2E2019] border border-amber-500/25 text-xs font-semibold text-amber-200 inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Funzone</span>
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              copyQuickShare();
            }}
            aria-label="Copy room invite link"
            className="h-9 px-3 rounded-lg bg-[#221712] hover:bg-[#2E2019] border border-amber-500/25 text-xs font-vf-mono font-bold text-amber-300 inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <span>{roomState.code}</span>
            {copiedQuick ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
          </button>

          {assignedRole === 'spectator' && (
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-300">
              <Eye className="w-3.5 h-3.5" aria-hidden="true" />
              Spectating
            </span>
          )}
        </div>

        {/* Center Tug-o-Meter Bar */}
        <div className="flex-1 min-w-[240px] max-w-[460px] mx-auto">
          <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider mb-1">
            <span className="text-red-400">Crimson Titans</span>
            <span className="font-vf-mono text-amber-300 tabular-nums">{timerStr}</span>
            <span className="text-cyan-400">Cyan Striders</span>
          </div>
          <div className="relative h-3.5 w-full rounded-full bg-[#241812] border border-amber-500/30 overflow-hidden">
            {/* Red pull fill from left */}
            <div
              className="absolute inset-y-0 left-0 bg-red-500/75 transition-all duration-75"
              style={{ width: `${ropePctFromLeft}%` }}
            />
            {/* Blue pull fill from right */}
            <div
              className="absolute inset-y-0 right-0 bg-cyan-500/75 transition-all duration-75"
              style={{ width: `${100 - ropePctFromLeft}%` }}
            />
            {/* Center hairline */}
            <div className="absolute inset-y-0 left-1/2 w-0.5 -translate-x-1/2 bg-amber-200/80" />
            {/* Moving knot marker */}
            <div
              className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-3.5 h-3.5 rounded-full bg-amber-300 border-2 border-stone-950 transition-all duration-75"
              style={{ left: `${ropePctFromLeft}%` }}
            />
          </div>
        </div>

        {/* Right Utility Buttons */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleMute();
            }}
            aria-label={muted ? 'Unmute audio' : 'Mute audio'}
            className="w-9 h-9 rounded-lg bg-[#221712] hover:bg-[#2E2019] border border-amber-500/25 flex items-center justify-center text-amber-200 cursor-pointer"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              if (roomState.phase === 'paused') resumeMatch();
              else pauseMatch();
            }}
            aria-label={roomState.phase === 'paused' ? 'Resume match' : 'Pause match'}
            className="w-9 h-9 rounded-lg bg-[#221712] hover:bg-[#2E2019] border border-amber-500/25 flex items-center justify-center text-amber-200 cursor-pointer"
          >
            {roomState.phase === 'paused' ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Main Arena Stage + Interactive Lower Dock */}
      <main className="mx-auto w-full max-w-[1200px] flex-1 px-4 sm:px-6 pb-6 flex flex-col gap-4">
        <div className={stageShake ? 'animate-vf-shake-word' : ''}>
          <TugOfWarStage room={roomState} burstTrigger={burstTrigger} />
        </div>

        {/* Live Funny Commentary Headline Strip (always visible!) */}
        <div
          aria-live="polite"
          data-testid="live-commentary-ticker"
          className="rounded-xl bg-[#221712] border border-amber-500/25 px-4 py-3 flex items-center gap-3"
        >
          <Megaphone className="w-5 h-5 text-amber-400 shrink-0" aria-hidden="true" />
          <div className="min-w-0 flex-1">
            {latestCommentary ? (
              <p key={latestCommentary.id} className="animate-vf-commentary text-sm sm:text-[15px] text-amber-50 leading-snug">
                <span className="font-bold text-amber-400 mr-2">{latestCommentary.speaker}:</span>
                {latestCommentary.text}
              </p>
            ) : (
              <p className="text-sm text-[#D6B8A3]">
                Live Commentary Booth is warming up the microphone...
              </p>
            )}
          </div>
          <span className="hidden sm:inline text-xs font-vf-mono text-[#D6B8A3] whitespace-nowrap shrink-0">
            {roomState.spectators.length} watching
          </span>
        </div>

        {/* Role-Specific Lower Interactive Dock */}
        {assignedRole === 'player' && me ? (
          <section
            aria-label="Typing strike zone"
            onClick={() => mobileInputRef.current?.focus()}
            className={`relative rounded-2xl p-5 sm:p-6 border transition-colors ${
              me.currentWord.isPower
                ? 'bg-[#2B1D10] border-amber-400/80'
                : 'bg-[#221712] border-amber-500/25'
            }`}
          >
            {/* Mobile / Touch soft-keyboard bridge */}
            <input
              ref={mobileInputRef}
              type="text"
              value=""
              aria-label="Type active word"
              autoCapitalize="off"
              autoCorrect="off"
              spellCheck={false}
              onChange={(e) => {
                const val = e.target.value;
                if (val.length > 0 && roomState.phase === 'playing') {
                  sendKeystroke(val[val.length - 1]);
                }
              }}
              className="sr-only"
            />

            <div className="flex flex-wrap items-center justify-between gap-4">
              {/* Active Word / Math Header */}
              <div className="flex flex-wrap items-center gap-2.5 text-xs font-bold uppercase tracking-wider">
                <span className={me.team === 'red' ? 'text-red-400' : 'text-cyan-400'}>
                  {TEAM_METADATA[me.team].name}
                </span>
                <span aria-hidden="true" className="text-stone-500">·</span>
                <span className="text-amber-200/90">
                  {roomState.challengeType === 'math' ? 'Math Blitz' : 'Fast Typing'} ({roomState.challengeDifficulty})
                </span>
                <span aria-hidden="true" className="text-stone-500">·</span>
                {me.currentWord.isPower ? (
                  <span className="inline-flex items-center gap-1 text-amber-300">
                    <Zap className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                    {roomState.challengeType === 'math' ? 'Golden Power Equation · 2x Pull' : 'Golden Power Word · 2x Pull Force'}
                  </span>
                ) : (
                  <span className="text-[#D6B8A3]">
                    {roomState.challengeType === 'math'
                      ? 'Type the answer digits to heave the rope'
                      : 'Type the word below to heave the rope'}
                  </span>
                )}
              </div>

              {/* Live Player Metrics */}
              <div className="flex items-center gap-5 text-xs sm:text-sm font-vf-mono tabular-nums">
                <div>
                  <span className="text-[#D6B8A3] mr-1.5">
                    {roomState.challengeType === 'math' ? 'SOLVES/M' : 'WPM'}
                  </span>
                  <span data-testid="player-wpm" className="font-bold text-amber-300">{me.wpm}</span>
                </div>
                <div>
                  <span className="text-[#D6B8A3] mr-1.5">ACC</span>
                  <span className="font-bold text-emerald-400">{accuracy}%</span>
                </div>
                <div className="inline-flex items-center gap-1">
                  <Flame className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
                  <span data-testid="player-streak" className="font-bold text-amber-200">{me.streak}x</span>
                </div>
              </div>
            </div>

            {/* Active Word / Equation Display + Next Queue */}
            <div className="mt-5 flex flex-col md:flex-row md:items-center md:justify-between gap-5">
              {roomState.challengeType === 'math' && me.currentWord.display ? (
                <div
                  key={wordShakeSeq}
                  data-testid="active-word-prompt"
                  data-answer={me.currentWord.text}
                  className={`flex flex-wrap items-center gap-4 font-vf-mono select-none ${
                    wordShakeSeq > 0 ? 'animate-vf-shake-word' : ''
                  }`}
                >
                  <span className="text-3xl sm:text-5xl font-bold text-amber-50 tracking-tight">
                    {me.currentWord.display}
                  </span>
                  <div className="inline-flex items-center gap-1.5 rounded-xl bg-[#160F0C] border-2 border-amber-400/70 px-4 py-1.5 text-3xl sm:text-4xl font-bold min-w-[110px]">
                    {me.currentWord.text.split('').map((digit, idx) => {
                      const isTyped = idx < me.typedIndex;
                      const isCurrent = idx === me.typedIndex;
                      return (
                        <span
                          key={`${idx}-${digit}`}
                          className={
                            isTyped
                              ? 'text-emerald-400'
                              : isCurrent
                                ? 'text-amber-300 underline decoration-2 underline-offset-4'
                                : 'text-stone-600'
                          }
                        >
                          {isTyped ? digit : '?'}
                        </span>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div
                  key={wordShakeSeq}
                  data-testid="active-word-prompt"
                  className={`font-vf-mono text-3xl sm:text-5xl font-bold tracking-[0.06em] select-none ${
                    wordShakeSeq > 0 ? 'animate-vf-shake-word' : ''
                  }`}
                >
                  {me.currentWord.text.split('').map((ch, idx) => {
                    const isTyped = idx < me.typedIndex;
                    const isCurrent = idx === me.typedIndex;
                    return (
                      <span
                        key={`${idx}-${ch}`}
                        className={
                          isTyped
                            ? me.currentWord.isPower
                              ? 'text-amber-300'
                              : 'text-emerald-400'
                            : isCurrent
                              ? 'text-stone-950 bg-amber-300 rounded px-1 -mx-0.5'
                              : 'text-amber-50/90'
                        }
                      >
                        {ch}
                      </span>
                    );
                  })}
                </div>
              )}

              {/* Next 2 Upcoming Words / Equations */}
              <div className="flex flex-wrap items-center gap-2.5 text-sm font-vf-mono">
                <span className="text-xs uppercase text-[#D6B8A3]">Next:</span>
                {me.upcomingWords.slice(0, 2).map((w, idx) => (
                  <span
                    key={`${w.display ?? w.text}-${idx}`}
                    className={`px-2.5 py-1 rounded-md border ${
                      w.isPower
                        ? 'bg-amber-500/15 border-amber-400/50 text-amber-300'
                        : 'bg-[#1A110D] border-amber-500/15 text-[#D6B8A3]'
                    }`}
                  >
                    {w.display ? w.display.replace(' =', '') : w.text}
                  </span>
                ))}
              </div>
            </div>

            {/* Compact Clickable Digit Keypad in Math Mode (for mouse & touch players!) */}
            {roomState.challengeType === 'math' && (
              <div className="mt-4 pt-3.5 border-t border-amber-500/15 flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] uppercase tracking-wider text-[#D6B8A3] mr-2">
                  Quick Digits:
                </span>
                {['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
                  <button
                    key={digit}
                    type="button"
                    tabIndex={-1}
                    onClick={(e) => {
                      e.stopPropagation();
                      e.currentTarget.blur();
                      if (roomState.phase === 'playing') {
                        sendKeystroke(digit);
                      }
                    }}
                    className="w-10 h-10 rounded-lg bg-[#160F0C] hover:bg-amber-400 hover:text-stone-950 border border-amber-500/30 font-vf-mono text-base font-bold text-amber-100 transition-colors cursor-pointer"
                  >
                    {digit}
                  </button>
                ))}
              </div>
            )}
          </section>
        ) : (
          /* Spectator Broadcast Booth: Hype Cheers + Commentary History + Live WPM Board */
          <section
            aria-label="Spectator broadcast booth"
            className="grid grid-cols-1 lg:grid-cols-12 gap-4"
          >
            {/* Cheer Controls + Commentary Log (7 cols) */}
            <div className="lg:col-span-7 rounded-2xl bg-[#221712] border border-cyan-500/30 p-5">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <h2 className="font-vf-display text-xl font-bold uppercase tracking-wide text-cyan-300">
                  Spectator Crowd Booth
                </h2>
                <span className="text-xs text-[#D6B8A3]">Drop a cheer into the live commentary!</span>
              </div>

              <div className="flex flex-wrap gap-2 mb-4">
                {SPECTATOR_CHEERS.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      soundEngine.playCheerPop();
                      sendCheer(c.id);
                    }}
                    className="px-3.5 py-2 rounded-lg bg-[#1A110D] hover:bg-amber-400 hover:text-stone-950 border border-amber-500/35 text-xs font-bold text-amber-200 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    {c.label}
                  </button>
                ))}
              </div>

              <div className="space-y-2 max-h-[205px] overflow-y-auto pr-1 pb-2">
                {roomState.commentary.slice(0, 6).map((line) => (
                  <div
                    key={line.id}
                    className="text-xs sm:text-sm text-amber-100/90 py-1.5 border-b border-amber-500/10 last:border-0"
                  >
                    <span className="font-bold text-amber-400 mr-1.5">{line.speaker}:</span>
                    {line.text}
                  </div>
                ))}
              </div>
            </div>

            {/* Live Puller Standings (5 cols) */}
            <div className="lg:col-span-5 rounded-2xl bg-[#221712] border border-amber-500/20 p-5">
              <h2 className="font-vf-display text-xl font-bold uppercase tracking-wide text-amber-200 mb-3">
                Live Pullers
              </h2>
              <div className="space-y-2">
                {sortedPlayers.map((p) => (
                  <div
                    key={p.id}
                    className="flex items-center justify-between gap-2 text-xs sm:text-sm bg-[#1A110D] px-3 py-2 rounded-lg"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={`font-bold uppercase text-[10px] ${
                          p.team === 'red' ? 'text-red-400' : 'text-cyan-400'
                        }`}
                      >
                        {p.team}
                      </span>
                      <span className="truncate font-semibold text-amber-50">{p.name}</span>
                    </div>
                    <div className="font-vf-mono text-xs text-[#D6B8A3] tabular-nums shrink-0">
                      <span className="text-amber-300 font-bold">{p.wpm}</span> WPM · {p.wordsCompleted}w
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}
      </main>

      {/* Paused Modal */}
      {roomState.phase === 'paused' && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="pause-modal-title"
          className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4"
        >
          <div className="w-full max-w-md rounded-2xl bg-[#221712] border border-amber-500/40 p-6 text-center shadow-2xl">
            <h2
              id="pause-modal-title"
              className="font-vf-display text-4xl font-extrabold uppercase tracking-wide text-amber-300"
            >
              Match Paused
            </h2>
            <p className="mt-2 text-sm text-[#D6B8A3]">
              Catch your breath and shake out those typing fingers.
            </p>
            <div className="mt-6 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playUiClick();
                  resumeMatch();
                }}
                className="w-full h-11 rounded-lg bg-amber-400 hover:bg-amber-300 text-stone-950 font-bold text-sm cursor-pointer"
              >
                Resume Match
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playWhistle();
                  restartMatch();
                }}
                className="w-full h-11 rounded-lg bg-[#2E2019] hover:bg-[#3B2A21] text-amber-100 font-semibold text-sm border border-amber-500/25 cursor-pointer"
              >
                Restart Round
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playUiClick();
                  onExitHub();
                }}
                className="w-full h-10 rounded-lg text-xs font-semibold text-[#D6B8A3] hover:text-amber-200 cursor-pointer"
              >
                Exit to Vegam Funtime
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Victory / Defeat Modal */}
      {roomState.phase === 'gameover' && roomState.winner && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="gameover-modal-title"
          className="fixed inset-0 z-40 flex items-center justify-center bg-black/78 p-4"
        >
          <div className="w-full max-w-lg rounded-2xl bg-[#221712] border border-amber-400/50 p-7 text-center shadow-2xl">
            <Trophy className="w-11 h-11 text-amber-400 mx-auto" aria-hidden="true" />
            <p className="mt-2 text-xs font-bold uppercase tracking-widest text-amber-300">
              {me
                ? roomState.winner === me.team
                  ? 'Victory!'
                  : 'Mud Bath Defeat!'
                : 'Match Complete'}
            </p>
            <h2
              id="gameover-modal-title"
              className={`mt-1 font-vf-display text-4xl sm:text-5xl font-extrabold uppercase tracking-tight ${
                roomState.winner === 'red' ? 'text-red-400' : 'text-cyan-400'
              }`}
            >
              {TEAM_METADATA[roomState.winner].name} Win!
            </h2>

            {latestCommentary && (
              <p className="mt-3 text-sm text-amber-100/90 leading-relaxed">
                “{latestCommentary.text}”
              </p>
            )}

            <div className="mt-6 grid grid-cols-3 gap-3">
              <div className="rounded-xl bg-[#1A110D] border border-amber-500/20 p-3">
                <p className="text-[11px] uppercase text-[#D6B8A3]">Duration</p>
                <p className="mt-1 font-vf-mono text-xl font-bold text-amber-200 tabular-nums">
                  {timerStr}
                </p>
              </div>
              <div className="rounded-xl bg-[#1A110D] border border-amber-500/20 p-3">
                <p className="text-[11px] uppercase text-[#D6B8A3]">MVP Speed</p>
                <p className="mt-1 font-vf-mono text-xl font-bold text-amber-300 tabular-nums">
                  {mvp?.wpm ?? 0} WPM
                </p>
              </div>
              <div className="rounded-xl bg-[#1A110D] border border-amber-500/20 p-3">
                <p className="text-[11px] uppercase text-[#D6B8A3]">Words</p>
                <p className="mt-1 font-vf-mono text-xl font-bold text-emerald-400 tabular-nums">
                  {me ? me.wordsCompleted : mvp?.wordsCompleted ?? 0}
                </p>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                data-start="true"
                onClick={() => {
                  soundEngine.playWhistle();
                  restartMatch();
                }}
                className="inline-flex items-center gap-2 px-6 h-11 rounded-xl bg-amber-400 hover:bg-amber-300 text-stone-950 font-bold text-sm cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
                Play Again
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playUiClick();
                  onExitHub();
                }}
                className="px-5 h-11 rounded-xl bg-[#2E2019] hover:bg-[#3A2820] text-amber-100 font-semibold text-sm border border-amber-500/25 cursor-pointer"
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
