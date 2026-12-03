import React, { useEffect, useRef, useState } from 'react';
import { GENERATED_ASSETS, TugAthleteCharacter } from '../central';
import type { TugRoomState } from '../game/types';

interface StageParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  alpha: number;
  size: number;
  color: string;
  active: boolean;
}

export interface TugOfWarStageProps {
  room: TugRoomState;
  burstTrigger: { seq: number; team: 'red' | 'blue'; power: boolean; typo: boolean };
}

export const TugOfWarStage: React.FC<TugOfWarStageProps> = ({ room, burstTrigger }) => {
  const particleCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [bgFailed, setBgFailed] = useState(false);

  const redPlayers = room.players.filter((p) => p.team === 'red');
  const bluePlayers = room.players.filter((p) => p.team === 'blue');

  // Map ropePos (-100..+100) to horizontal pixel offset percentage (-22%..+22%)
  const clampedPos = Math.max(-100, Math.min(100, room.ropePos));
  const shiftPct = (clampedPos / 100) * 20;
  const highStrain = Math.abs(room.ropeVelocity) > 8;

  // Zero-GC pooled particle canvas for dirt kicks, golden power sparks, and stumble puffs
  const poolRef = useRef<StageParticle[]>([]);
  const poolCursorRef = useRef(0);
  const startParticleLoopRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    const canvas = particleCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (poolRef.current.length === 0) {
      poolRef.current = Array.from({ length: 64 }, () => ({
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        alpha: 0,
        size: 4,
        color: '#F59E0B',
        active: false,
      }));
    }

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      canvas.height = Math.max(1, Math.floor(rect.height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    let rafId = 0;
    let running = false;
    let last = performance.now();

    const loop = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;

      const rect = canvas.getBoundingClientRect();
      ctx.clearRect(0, 0, rect.width, rect.height);

      let anyActive = false;
      const pool = poolRef.current;
      for (let i = 0; i < pool.length; i++) {
        const p = pool[i];
        if (!p.active) continue;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 260 * dt;
        p.alpha -= dt * 1.9;
        if (p.alpha <= 0) {
          p.active = false;
          continue;
        }
        anyActive = true;
        ctx.globalAlpha = Math.max(0, p.alpha);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      if (anyActive) {
        rafId = window.requestAnimationFrame(loop);
      } else {
        running = false;
      }
    };

    startParticleLoopRef.current = () => {
      if (!running) {
        running = true;
        last = performance.now();
        rafId = window.requestAnimationFrame(loop);
      }
    };

    return () => {
      window.cancelAnimationFrame(rafId);
      startParticleLoopRef.current = null;
      ro.disconnect();
    };
  }, []);

  useEffect(() => {
    if (burstTrigger.seq === 0) return;
    const canvas = particleCanvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const centerX = rect.width * (0.5 + shiftPct / 100);
    const originX =
      burstTrigger.team === 'red' ? rect.width * 0.28 + (shiftPct / 100) * rect.width : rect.width * 0.72 + (shiftPct / 100) * rect.width;
    const originY = rect.height * 0.68;

    const count = burstTrigger.power ? 20 : burstTrigger.typo ? 10 : 12;
    const palette = burstTrigger.typo
      ? ['#94A3B8', '#CBD5E1']
      : burstTrigger.power
        ? ['#FACC15', '#F59E0B', '#FEF08A']
        : burstTrigger.team === 'red'
          ? ['#EF4444', '#FCA5A5', '#D97706']
          : ['#06B6D4', '#67E8F9', '#D97706'];

    const pool = poolRef.current;
    if (pool.length === 0) return;

    for (let i = 0; i < count; i++) {
      const p = pool[poolCursorRef.current];
      poolCursorRef.current = (poolCursorRef.current + 1) % pool.length;
      p.x = burstTrigger.power ? centerX + (Math.random() - 0.5) * 40 : originX + (Math.random() - 0.5) * 32;
      p.y = originY + (Math.random() - 0.5) * 20;
      p.vx = (Math.random() - 0.5) * 220;
      p.vy = -80 - Math.random() * 160;
      p.alpha = 1;
      p.size = burstTrigger.power ? 3.5 + Math.random() * 4 : 2.5 + Math.random() * 3;
      p.color = palette[i % palette.length];
      p.active = true;
    }
    startParticleLoopRef.current?.();
  }, [burstTrigger, shiftPct]);

  return (
    <div
      data-testid="tug-arena-stage"
      data-rope-pos={Math.round(clampedPos)}
      className="relative w-full h-[300px] sm:h-[340px] md:h-[370px] overflow-hidden rounded-2xl border border-amber-500/25 bg-[#1B120E]"
    >
      {/* Generated Colosseum Backdrop */}
      {!bgFailed ? (
        <img
          src={GENERATED_ASSETS.tugArenaBackdrop}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          onError={() => setBgFailed(true)}
          className="absolute inset-0 h-full w-full object-cover object-center opacity-85"
        />
      ) : (
        <div
          aria-hidden="true"
          className="absolute inset-0"
          style={{
            background: 'linear-gradient(180deg, #121B2E 0%, #3E2216 55%, #1E110C 100%)',
          }}
        />
      )}

      {/* Measured contrast scrim so upper HUD & characters pop cleanly */}
      <div
        aria-hidden="true"
        className="absolute inset-0"
        style={{
          background:
            'linear-gradient(180deg, rgba(16,12,10,0.52) 0%, rgba(16,12,10,0.16) 45%, rgba(22,14,10,0.72) 100%)',
        }}
      />

      {/* Arena Floor Mud Pit & Win Lines */}
      <div className="absolute inset-x-0 bottom-0 h-[108px] pointer-events-none">
        {/* Red Victory Line (Left Pit Edge 33%) */}
        <div
          className="absolute top-6 bottom-3 left-[33%] w-0.5 bg-red-500/85"
          aria-hidden="true"
        >
          <span className="absolute bottom-0.5 right-2 text-[10px] font-vf-mono font-bold tracking-wider text-red-300 bg-[#1B120E]/85 px-1.5 py-0.5 rounded whitespace-nowrap">
            RED WIN
          </span>
        </div>

        {/* Center Mud Pit */}
        <div
          className="absolute bottom-3 left-1/2 -translate-x-1/2 w-[170px] h-[36px] rounded-full border-2 border-amber-900/80"
          style={{
            background: 'radial-gradient(ellipse at center, #3F2414 0%, #24130B 80%)',
          }}
          aria-hidden="true"
        />
        <div
          className="absolute top-5 bottom-3 left-1/2 -translate-x-1/2 w-0.5 border-l-2 border-dashed border-amber-300/65"
          aria-hidden="true"
        />

        {/* Blue Victory Line (Right Pit Edge 67%) */}
        <div
          className="absolute top-6 bottom-3 right-[33%] w-0.5 bg-cyan-400/85"
          aria-hidden="true"
        >
          <span className="absolute bottom-0.5 left-2 text-[10px] font-vf-mono font-bold tracking-wider text-cyan-300 bg-[#1B120E]/85 px-1.5 py-0.5 rounded whitespace-nowrap">
            BLUE WIN
          </span>
        </div>
      </div>

      {/* Dynamic Rope + Characters Rig shifting horizontally with ropePos */}
      <div
        className="absolute inset-x-0 bottom-7 flex items-end justify-center transition-transform duration-75 ease-out will-change-transform"
        style={{
          transform: `translateX(${shiftPct}%)`,
        }}
      >
        <div className="relative flex items-end justify-between w-[86%] max-w-[920px] px-2">
          {/* Braided SVG Rope spanning across both teams */}
          <div
            className={`absolute left-[6%] right-[6%] bottom-[52px] z-10 pointer-events-none ${
              highStrain ? 'animate-vf-rope-strain' : ''
            }`}
          >
            <svg viewBox="0 0 800 32" className="w-full h-8 overflow-visible" preserveAspectRatio="none">
              {/* Outer dark stroke for rope readability */}
              <path
                d="M0 16 Q400 20 800 16"
                stroke="#180F0A"
                strokeWidth="12"
                strokeLinecap="round"
                fill="none"
              />
              {/* Warm hemp braided base */}
              <path
                d="M0 16 Q400 20 800 16"
                stroke="#D9A05B"
                strokeWidth="7.5"
                strokeLinecap="round"
                fill="none"
              />
              {/* Braided twist dashes */}
              <path
                d="M0 16 Q400 20 800 16"
                stroke="#854D0E"
                strokeWidth="7"
                strokeDasharray="10 10"
                strokeLinecap="round"
                fill="none"
              />
              {/* Glowing Amber Center Ribbon Flag */}
              <g transform="translate(400, 17)">
                <rect x="-6" y="-8" width="12" height="16" rx="3" fill="#F59E0B" stroke="#180F0A" strokeWidth="2" />
                <path
                  d="M-3 8 L-10 27 L0 21 L10 27 L3 8 Z"
                  fill="#FACC15"
                  stroke="#180F0A"
                  strokeWidth="1.8"
                />
              </g>
            </svg>
          </div>

          {/* Left Team: Crimson Titans */}
          <div className="relative z-20 flex items-end gap-1 sm:gap-2">
            {redPlayers.map((player) => (
              <TugAthleteCharacter
                key={player.id}
                team="red"
                state={player.characterState}
                isBot={player.isBot}
                name={player.name}
                streak={player.streak}
                className="scale-90 sm:scale-100"
              />
            ))}
          </div>

          {/* Right Team: Cyan Striders */}
          <div className="relative z-20 flex items-end flex-row-reverse gap-1 sm:gap-2">
            {bluePlayers.map((player) => (
              <TugAthleteCharacter
                key={player.id}
                team="blue"
                state={player.characterState}
                isBot={player.isBot}
                name={player.name}
                streak={player.streak}
                className="scale-90 sm:scale-100"
              />
            ))}
          </div>
        </div>
      </div>

      {/* Floating Spectator Cheers */}
      <div className="pointer-events-none absolute top-4 left-4 right-4 z-30 flex justify-center gap-3 overflow-hidden">
        {room.recentCheers.slice(0, 3).map((cheer) => (
          <div
            key={cheer.id}
            className="animate-vf-cheer px-3 py-1 rounded-md bg-amber-400 text-slate-950 font-vf-display text-sm font-extrabold tracking-wide shadow-md"
          >
            {cheer.spectatorName}: {cheer.label}
          </div>
        ))}
      </div>

      {/* Pooled Canvas2D Particle Layer */}
      <canvas
        ref={particleCanvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-25 h-full w-full"
      />
    </div>
  );
};
