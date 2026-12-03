import React, { useState } from 'react';
import { ArrowRight, Eye, Gamepad2, Users, Volume2, VolumeX } from 'lucide-react';
import {
  BUILDER_QUIPS,
  BuilderCharacterScene,
  GAME_CATALOG,
  soundEngine,
  type BuilderAnimState,
} from '../central';
import { NotebookGridBackground } from './NotebookGridBackground';

export interface LandingHubProps {
  onOpenGame: (opts: {
    gameId: 'tug-of-war';
    mode: 'online' | 'solo';
    roomCode?: string;
    role?: 'player' | 'spectator';
  }) => void;
  muted: boolean;
  onToggleMute: () => void;
}

export const LandingHub: React.FC<LandingHubProps> = ({
  onOpenGame,
  muted,
  onToggleMute,
}) => {
  const [joinCode, setJoinCode] = useState('');
  const [joinRole, setJoinRole] = useState<'player' | 'spectator'>('player');
  const [joinError, setJoinError] = useState<string | null>(null);
  const [builderState, setBuilderState] = useState<BuilderAnimState>('hammering');
  const [builderQuipIndex, setBuilderQuipIndex] = useState<number | null>(null);
  const [imgFailed, setImgFailed] = useState(false);

  const primaryGame = GAME_CATALOG[0];

  const handleJoinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = joinCode.trim().toUpperCase();
    if (!/^[A-Z0-9-]{4,12}$/.test(cleaned)) {
      setJoinError('Enter a valid room code like VF-7K9P.');
      return;
    }
    setJoinError(null);
    soundEngine.playUiClick();
    onOpenGame({
      gameId: 'tug-of-war',
      mode: 'online',
      roomCode: cleaned,
      role: joinRole,
    });
  };

  const handleBuilderClick = () => {
    soundEngine.playHammerClank();
    setBuilderState('boosted');
    setBuilderQuipIndex((prev) => (prev === null ? 0 : (prev + 1) % BUILDER_QUIPS.length));
    window.setTimeout(() => {
      setBuilderState('hammering');
    }, 1100);
  };

  return (
    <div className="relative min-h-screen text-slate-50 selection:bg-amber-500/30">
      <NotebookGridBackground />

      <div className="relative z-10 flex min-h-screen flex-col">
        {/* Strict 3-Zone Top Bar Contract */}
        <header className="w-full border-b border-slate-800/80 bg-[#0B1017]/85">
          <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-8 px-6 py-4">
            {/* Zone 1: Single-line Brand Wordmark */}
            <a
              href="#top"
              className="font-vf-display text-xl font-extrabold tracking-tight text-slate-50 whitespace-nowrap shrink-0 flex items-center gap-2.5"
            >
              <svg
                width="26"
                height="26"
                viewBox="0 0 28 28"
                fill="none"
                aria-hidden="true"
                className="shrink-0"
              >
                <rect x="2" y="2" width="24" height="24" rx="6" fill="#172131" stroke="#F59E0B" strokeWidth="2" />
                <path d="M9 10 L14 20 L19 10" stroke="#F59E0B" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
                <circle cx="14" cy="7" r="1.8" fill="#38BDF8" />
              </svg>
              Vegam Funtime
            </a>

            {/* Zone 2: Clean Single-Line Nav Links */}
            <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-300">
              <a href="#games" className="hover:text-amber-400 transition-colors whitespace-nowrap shrink-0">
                Games
              </a>
              <a href="#join-room" className="hover:text-amber-400 transition-colors whitespace-nowrap shrink-0">
                Join Room
              </a>
              <a href="#how-to-play" className="hover:text-amber-400 transition-colors whitespace-nowrap shrink-0">
                How to Play
              </a>
            </nav>

            {/* Zone 3: Single Primary Action */}
            <div className="flex items-center shrink-0">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playUiClick();
                  onOpenGame({ gameId: 'tug-of-war', mode: 'online' });
                }}
                className="px-4 py-2 text-sm font-semibold text-slate-950 bg-amber-400 hover:bg-amber-300 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
              >
                Create Room
              </button>
            </div>
          </div>
        </header>

        <main id="top" className="mx-auto w-full max-w-[1200px] flex-1 px-6 pt-7 pb-14">
          {/* Hero Section: Balanced 2-Column Split so Game Cards sit cleanly above the fold */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-end">
            <div className="lg:col-span-6">
              <p className="text-xs sm:text-sm font-semibold tracking-wide text-amber-400 mb-1.5">
                Vegam Funtime · Online Funzone
              </p>
              <h1
                className="font-vf-display font-extrabold tracking-tight text-slate-50 leading-[1.04]"
                style={{ fontSize: 'clamp(2.4rem, 4.4vw, 3.6rem)', textWrap: 'balance' }}
              >
                Can you win?
              </h1>
              <p className="mt-2.5 max-w-xl text-sm md:text-[15px] leading-relaxed text-slate-300">
                Spin up a private room in one click, share the link with up to 6 players, or watch
                live from the spectator stands with comedy commentary.
              </p>
            </div>

            {/* Inline Join Room Form aligned right on desktop */}
            <div className="lg:col-span-6">
              <form
                id="join-room"
                onSubmit={handleJoinSubmit}
                className="flex flex-col sm:flex-row sm:items-end gap-2.5 rounded-xl bg-[#111824]/90 border border-slate-800/90 p-3.5"
                noValidate
              >
                <div className="flex-1 min-w-0">
                  <label htmlFor="room-code-input" className="block text-xs font-medium text-slate-400 mb-1">
                    Join by room code
                  </label>
                  <input
                    id="room-code-input"
                    type="text"
                    value={joinCode}
                    onChange={(e) => {
                      setJoinCode(e.target.value.toUpperCase());
                      if (joinError) setJoinError(null);
                    }}
                    placeholder="e.g. VF-7K9P"
                    maxLength={12}
                    className="w-full h-10 rounded-lg bg-[#0B1017] border border-slate-700/80 px-3 text-sm font-vf-mono text-slate-100 placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
                  />
                </div>

                <div className="flex items-center p-1 h-10 rounded-lg bg-[#0B1017] border border-slate-700/80 shrink-0">
                  <button
                    type="button"
                    onClick={() => setJoinRole('player')}
                    className={`px-3 h-full rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      joinRole === 'player'
                        ? 'bg-slate-800 text-amber-300'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    Play
                  </button>
                  <button
                    type="button"
                    onClick={() => setJoinRole('spectator')}
                    className={`px-3 h-full rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      joinRole === 'spectator'
                        ? 'bg-slate-800 text-sky-300'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    Spectate
                  </button>
                </div>

                <button
                  type="submit"
                  className="h-10 px-4 rounded-lg bg-slate-100 hover:bg-white text-slate-950 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
                >
                  Join Room
                </button>
              </form>
              {joinError && (
                <p role="alert" className="mt-1.5 text-xs font-medium text-rose-400">
                  {joinError}
                </p>
              )}
            </div>
          </section>

          {/* Game Listing Cards */}
          <section id="games" aria-labelledby="games-heading" className="mt-8">
            <div className="flex flex-wrap items-baseline justify-between gap-4 mb-4">
              <h2 id="games-heading" className="font-vf-display text-2xl font-bold tracking-tight text-slate-50">
                Choose Your Arena
              </h2>
              <p className="text-xs md:text-sm text-slate-400">
                Each game transforms the world, fonts, sound, and controls
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
              {/* Card 1: Tug of War (Typing Fast) — Featured 7 columns */}
              <article className="lg:col-span-7 group relative flex flex-col overflow-hidden rounded-2xl bg-[#111824] border border-slate-700/70 transition-transform duration-200 hover:-translate-y-1">
                <div className="relative h-[240px] sm:h-[260px] w-full overflow-hidden bg-[#221712]">
                  {!imgFailed ? (
                    <img
                      src={primaryGame.artworkUrl}
                      alt="Crimson and Cyan athletes clashing in Tug of War: Keystroke Clash colosseum"
                      referrerPolicy="no-referrer"
                      onError={() => setImgFailed(true)}
                      className="h-full w-full object-cover object-center transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                  ) : (
                    <div
                      className="flex h-full w-full items-center justify-center"
                      style={{ background: primaryGame.fallbackGradient }}
                    >
                      <Gamepad2 className="w-16 h-16 text-amber-300/80" />
                    </div>
                  )}
                  <div
                    className="absolute inset-0 pointer-events-none"
                    style={{
                      background:
                        'linear-gradient(180deg, rgba(17,24,36,0.04) 0%, rgba(17,24,36,0.28) 58%, rgba(17,24,36,0.96) 100%)',
                    }}
                  />
                </div>

                <div className="flex flex-1 flex-col justify-between p-5 pt-2.5">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-amber-300/90 mb-1.5">
                      <span>Fast-Typing Rope Battle</span>
                      <span aria-hidden="true">·</span>
                      <span className="text-slate-300">2–6 Online or Solo vs CPU</span>
                      <span aria-hidden="true">·</span>
                      <span className="text-sky-300">Spectators & Commentary</span>
                    </div>

                    <h3 className="font-vf-display text-2xl font-extrabold tracking-tight text-white">
                      {primaryGame.title}
                    </h3>

                    <p className="mt-1.5 text-sm leading-relaxed text-slate-300">
                      {primaryGame.description}
                    </p>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playUiClick();
                        onOpenGame({ gameId: 'tug-of-war', mode: 'online' });
                      }}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-sm font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
                    >
                      Play Tug of War
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playUiClick();
                        onOpenGame({ gameId: 'tug-of-war', mode: 'solo' });
                      }}
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 text-sm font-semibold border border-slate-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
                    >
                      Solo vs CPU
                    </button>
                  </div>
                </div>
              </article>

              {/* Card 2: Untitled Next Game Construction Card (Bob-the-Builder Animation) — 5 columns */}
              <div className="lg:col-span-5 flex flex-col">
                <button
                  type="button"
                  onClick={handleBuilderClick}
                  aria-label="Next game is under construction. Click to make the builder hammer faster."
                  data-testid="construction-card"
                  className="group relative flex flex-1 flex-col justify-between overflow-hidden rounded-2xl bg-[#111824] border border-dashed border-amber-500/45 text-left transition-all duration-200 hover:border-amber-400/80 hover:-translate-y-1 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 min-h-[360px]"
                >
                  {/* Full animated Bob-the-Builder construction stage (intentionally NO game title) */}
                  <div className="relative h-[260px] w-full bg-[#151D2B]">
                    <BuilderCharacterScene animState={builderState} />
                  </div>

                  {/* Quiet construction status strip (zero fake game title) */}
                  <div className="flex-1 p-5 bg-[#111824] border-t border-slate-800/80 flex flex-col justify-center">
                    <div className="flex items-center justify-between gap-2 text-xs font-semibold text-amber-400">
                      <span>Under Construction</span>
                      <span className="text-slate-400 font-normal">Tap to cheer the builder</span>
                    </div>
                    <p className="mt-2 text-sm leading-relaxed text-slate-300">
                      {builderQuipIndex !== null
                        ? BUILDER_QUIPS[builderQuipIndex]
                        : 'Our hard-hat crew is hammering away on the next arena. Check back soon while you dominate Tug of War.'}
                    </p>
                  </div>
                </button>
              </div>
            </div>
          </section>

          {/* How It Works Editorial Strip */}
          <section id="how-to-play" className="mt-16 pt-10 border-t border-slate-800/80">
            <h2 className="font-vf-display text-xl md:text-2xl font-bold text-slate-100 mb-7">
              How Vegam Funtime Works
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              <div>
                <div className="flex items-center gap-2 text-amber-400 text-sm font-semibold mb-2">
                  <Users className="w-4 h-4" aria-hidden="true" />
                  <span>01. Share a Room Link</span>
                </div>
                <p className="text-sm leading-relaxed text-slate-400">
                  Create an online room for up to 6 players (3v3), copy the player or spectator link,
                  and start as soon as 2 challengers join — or practice solo against CPU bots.
                </p>
              </div>

              <div>
                <div className="flex items-center gap-2 text-amber-400 text-sm font-semibold mb-2">
                  <Gamepad2 className="w-4 h-4" aria-hidden="true" />
                  <span>02. Type Fast, Pull Hard</span>
                </div>
                <p className="text-sm leading-relaxed text-slate-400">
                  Every accurate keystroke cranks rope tension. Chain streaks and nail golden Power
                  Words for 2x heave force while dodging typo stumbles.
                </p>
              </div>

              <div>
                <div className="flex items-center gap-2 text-sky-400 text-sm font-semibold mb-2">
                  <Eye className="w-4 h-4" aria-hidden="true" />
                  <span>03. Spectate & Heckle Live</span>
                </div>
                <p className="text-sm leading-relaxed text-slate-400">
                  Room full or want to watch? Join as a spectator to drop crowd cheers and read live
                  comedy play-by-play roasting every slip and comeback.
                </p>
              </div>
            </div>
          </section>
        </main>

        {/* Quiet Footer */}
        <footer className="border-t border-slate-800/70 bg-[#0B1017]/90">
          <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-4 px-6 py-5 text-xs text-slate-400">
            <span>Vegam Funtime · Multiplayer Arcade Funzone</span>
            <button
              type="button"
              onClick={onToggleMute}
              aria-label={muted ? 'Unmute sound effects' : 'Mute sound effects'}
              className="inline-flex items-center gap-1.5 text-slate-300 hover:text-amber-400 transition-colors cursor-pointer"
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              <span>{muted ? 'Sound Off' : 'Sound On'}</span>
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
};
