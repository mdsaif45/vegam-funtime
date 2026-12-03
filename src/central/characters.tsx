import React from 'react';
import { CHARACTER_STATE_ANIMATIONS, type BuilderAnimState, type CharacterMoveState } from './animations';

export interface TugAthleteProps {
  team: 'red' | 'blue';
  state: CharacterMoveState;
  isBot?: boolean;
  name: string;
  streak?: number;
  className?: string;
}

/**
 * Central reusable Tug-of-War Athlete SVG Character.
 * Faces right by default (pulling left for Red team); Blue team mirrors horizontally.
 * Supports all 9 character move states plus CPU Bot visor/antenna variant.
 */
export const TugAthleteCharacter: React.FC<TugAthleteProps> = ({
  team,
  state,
  isBot = false,
  name,
  streak = 0,
  className = '',
}) => {
  const cfg = CHARACTER_STATE_ANIMATIONS[state];
  const isRed = team === 'red';
  const primary = isRed ? '#EF4444' : '#06B6D4';
  const dark = isRed ? '#991B1B' : '#155E75';
  const highlight = isRed ? '#FCA5A5' : '#A5F3FC';
  const skin = isBot ? '#94A3B8' : isRed ? '#F2B892' : '#E9B28B';
  const outline = '#120C0A';

  return (
    <div
      className={`relative flex flex-col items-center select-none ${className}`}
      data-character-state={state}
    >
      {/* Streak flame cue above head */}
      {streak >= 3 && state !== 'defeat' && (
        <div
          className="mb-0.5 text-[11px] font-vf-mono font-bold tracking-tight px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-400/40 whitespace-nowrap"
          aria-hidden="true"
        >
          {streak}x
        </div>
      )}

      <div
        className={`transition-transform duration-150 ${cfg.cssClass}`}
        style={{
          transform: isRed ? undefined : 'scaleX(-1)',
        }}
      >
        <svg
          width="88"
          height="104"
          viewBox="0 0 88 104"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
          className="overflow-visible"
        >
          {/* Ground shadow */}
          <ellipse cx="44" cy="98" rx="24" ry="5.5" fill="rgba(0,0,0,0.42)" />

          {/* Character rig rotated by leanDeg */}
          <g transform={`rotate(${cfg.leanDeg} 44 88)`}>
            {/* Back leg */}
            <path
              d="M36 66 L24 91 L17 91"
              stroke={dark}
              strokeWidth="9.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M36 66 L24 91 L17 91"
              stroke={outline}
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity="0.4"
            />

            {/* Front planted leg */}
            <path
              d="M47 66 L58 90 L67 90"
              stroke={primary}
              strokeWidth="10"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {/* Boot sole */}
            <rect x="57" y="87" width="14" height="6" rx="3" fill={outline} />
            <rect x="13" y="87" width="13" height="6" rx="3" fill={outline} />

            {/* Torso armor / athletic jersey */}
            <path
              d="M32 39 C32 35 52 35 53 39 L55 68 C55 71 31 71 31 68 Z"
              fill={primary}
              stroke={outline}
              strokeWidth="2.6"
            />
            {/* Chest stripe detail */}
            <path d="M35 45 L51 45 L50 54 L36 54 Z" fill={dark} />
            <path d="M38 48 L48 48" stroke={highlight} strokeWidth="2.2" strokeLinecap="round" />

            {/* Back arm gripping rope or celebrating */}
            {state === 'victory' ? (
              <>
                <path
                  d="M34 43 L20 20"
                  stroke={skin}
                  strokeWidth="7.5"
                  strokeLinecap="round"
                />
                <path
                  d="M52 43 L66 20"
                  stroke={skin}
                  strokeWidth="7.5"
                  strokeLinecap="round"
                />
              </>
            ) : (
              <>
                {/* Rear pulling arm */}
                <path
                  d={`M35 46 L${54 + cfg.armOffset} 55 L${66 + cfg.armOffset} 53`}
                  stroke={skin}
                  strokeWidth="7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                {/* Front pulling arm */}
                <path
                  d={`M48 46 L${61 + cfg.armOffset} 56 L${74 + cfg.armOffset} 53`}
                  stroke={skin}
                  strokeWidth="7.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                {/* Gloves gripping rope */}
                <circle
                  cx={66 + cfg.armOffset}
                  cy="53"
                  r="4.5"
                  fill={dark}
                  stroke={outline}
                  strokeWidth="2"
                />
                <circle
                  cx={74 + cfg.armOffset}
                  cy="53"
                  r="4.8"
                  fill={primary}
                  stroke={outline}
                  strokeWidth="2"
                />
              </>
            )}

            {/* Head */}
            <g transform="translate(42, 22)">
              {/* Bot antenna */}
              {isBot && (
                <>
                  <line x1="0" y1="-13" x2="0" y2="-22" stroke="#CBD5E1" strokeWidth="2.4" />
                  <circle cx="0" cy="-23" r="3.2" fill="#FACC15" stroke={outline} strokeWidth="1.6" />
                </>
              )}

              {/* Head silhouette */}
              {isBot ? (
                <rect
                  x="-13"
                  y="-13"
                  width="26"
                  height="25"
                  rx="7"
                  fill="#64748B"
                  stroke={outline}
                  strokeWidth="2.6"
                />
              ) : (
                <circle cx="0" cy="0" r="13.5" fill={skin} stroke={outline} strokeWidth="2.6" />
              )}

              {/* Headband with trailing tails */}
              {!isBot && (
                <>
                  <path
                    d="M-13 -4 Q0 -8 13 -4 L13 0 Q0 -4 -13 0 Z"
                    fill={primary}
                    stroke={outline}
                    strokeWidth="1.6"
                  />
                  <path
                    d="M-13 -2 L-23 -7 M-13 0 L-22 3"
                    stroke={primary}
                    strokeWidth="3.2"
                    strokeLinecap="round"
                  />
                </>
              )}

              {/* Eyes / Bot Visor */}
              {isBot ? (
                <rect
                  x="-8"
                  y="-5"
                  width="18"
                  height="8"
                  rx="3"
                  fill={state === 'stumble' ? '#F43F5E' : '#FACC15'}
                  stroke={outline}
                  strokeWidth="1.8"
                />
              ) : (
                <>
                  {cfg.expression === 'ko' ? (
                    <>
                      <path d="M-2 -2 L3 3 M3 -2 L-2 3" stroke={outline} strokeWidth="2" />
                      <path d="M6 -2 L11 3 M11 -2 L6 3" stroke={outline} strokeWidth="2" />
                    </>
                  ) : (
                    <>
                      <circle cx="2" cy="1" r="2.1" fill={outline} />
                      <circle cx="9" cy="1" r="2.1" fill={outline} />
                      {(cfg.expression === 'grit' || cfg.expression === 'strain') && (
                        <path
                          d="M-1 -3 L5 -1 M12 -3 L7 -1"
                          stroke={outline}
                          strokeWidth="2"
                          strokeLinecap="round"
                        />
                      )}
                    </>
                  )}
                </>
              )}

              {/* Mouth expressions */}
              {cfg.expression === 'calm' && (
                <path d="M2 7 Q6 9 9 7" stroke={outline} strokeWidth="2" strokeLinecap="round" />
              )}
              {cfg.expression === 'grit' && (
                <rect x="1" y="6" width="8" height="3.5" rx="1.2" fill="#FFFFFF" stroke={outline} strokeWidth="1.5" />
              )}
              {cfg.expression === 'strain' && (
                <ellipse cx="6" cy="8" rx="4.5" ry="3" fill="#7F1D1D" stroke={outline} strokeWidth="1.6" />
              )}
              {cfg.expression === 'shock' && (
                <circle cx="6" cy="8" r="3.4" fill="#1E293B" stroke={outline} strokeWidth="1.6" />
              )}
              {cfg.expression === 'joy' && (
                <path d="M1 6 Q6 12 11 6 Z" fill="#FFFFFF" stroke={outline} strokeWidth="1.6" />
              )}

              {/* Sweat drops during strain/pull */}
              {cfg.sweatVisible && (
                <path
                  d="M-15 -10 Q-18 -5 -15 -3 Q-12 -5 -15 -10 Z"
                  fill="#38BDF8"
                />
              )}

              {/* Dizzy stars on stumble / defeat */}
              {cfg.dizzyVisible && (
                <g>
                  <circle cx="-11" cy="-17" r="2.5" fill="#FACC15" />
                  <circle cx="0" cy="-21" r="3" fill="#F59E0B" />
                  <circle cx="11" cy="-16" r="2.2" fill="#FACC15" />
                </g>
              )}
            </g>
          </g>
        </svg>
      </div>

      {/* Crisp compact player nameplate below boots */}
      <div
        className="mt-0.5 max-w-[92px] truncate text-[11px] font-semibold tracking-tight px-2 py-0.5 rounded bg-black/60 text-white/95 border border-white/10"
        title={name}
      >
        {isBot ? `${name}` : name}
      </div>
    </div>
  );
};

export interface BuilderSceneProps {
  animState?: BuilderAnimState;
  className?: string;
}

/**
 * Central reusable Bob-the-Builder inspired animated construction scene
 * for the untitled "Next Game Under Construction" card on the Vegam Funtime landing page.
 */
export const BuilderCharacterScene: React.FC<BuilderSceneProps> = ({
  animState = 'hammering',
  className = '',
}) => {
  const hammerClass = animState === 'boosted' ? 'animate-vf-hammer-fast' : 'animate-vf-hammer';

  return (
    <div className={`relative w-full h-full overflow-hidden select-none ${className}`}>
      {/* Blueprint draft backdrop grid */}
      <div
        className="absolute inset-0 opacity-25"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(245,158,11,0.22) 1px, transparent 1px), linear-gradient(to bottom, rgba(245,158,11,0.22) 1px, transparent 1px)',
          backgroundSize: '28px 28px',
        }}
      />

      {/* Overhead swaying crane with mystery "?" crate */}
      <div className="absolute right-8 top-0 w-28 h-36 pointer-events-none">
        <svg viewBox="0 0 120 145" className="w-full h-full overflow-visible" aria-hidden="true">
          {/* Crane boom */}
          <rect x="0" y="6" width="120" height="8" rx="2" fill="#F59E0B" stroke="#18181B" strokeWidth="2" />
          <path d="M12 6 L22 14 M32 6 L42 14 M52 6 L62 14 M72 6 L82 14 M92 6 L102 14" stroke="#18181B" strokeWidth="2" />
          {/* Swinging cable + crate */}
          <g className="animate-vf-crane">
            <line x1="60" y1="14" x2="60" y2="62" stroke="#CBD5E1" strokeWidth="2.5" strokeDasharray="4 2" />
            <path d="M54 62 Q60 72 66 62" stroke="#F59E0B" strokeWidth="3.2" fill="none" />
            <rect x="34" y="68" width="52" height="44" rx="6" fill="#334155" stroke="#F59E0B" strokeWidth="2.5" />
            <line x1="34" y1="78" x2="86" y2="78" stroke="#F59E0B" strokeWidth="1.5" opacity="0.5" />
            <text
              x="60"
              y="100"
              textAnchor="middle"
              fill="#FBBF24"
              fontSize="24"
              fontWeight="800"
              fontFamily="var(--vf-font-display)"
            >
              ?
            </text>
          </g>
        </svg>
      </div>

      {/* Main animated Builder character + workbench */}
      <div className="relative z-10 flex items-end justify-center h-full pt-8 pb-7 px-4">
        <svg
          viewBox="0 0 260 190"
          className="w-full max-w-[290px] h-auto overflow-visible"
          aria-label="Animated construction builder hammering the next upcoming game"
        >
          {/* Steel scaffolding behind */}
          <g opacity="0.35">
            <rect x="18" y="24" width="6" height="145" fill="#94A3B8" />
            <rect x="234" y="24" width="6" height="145" fill="#94A3B8" />
            <line x1="21" y1="44" x2="237" y2="44" stroke="#94A3B8" strokeWidth="3" />
            <line x1="21" y1="100" x2="237" y2="100" stroke="#94A3B8" strokeWidth="3" />
            <line x1="21" y1="44" x2="237" y2="100" stroke="#94A3B8" strokeWidth="1.5" />
          </g>

          {/* Ground shadow */}
          <ellipse cx="130" cy="172" rx="92" ry="9" fill="rgba(0,0,0,0.45)" />

          {/* Traffic cone left */}
          <g transform="translate(24, 134)">
            <polygon points="14,0 26,34 2,34" fill="#F97316" stroke="#18181B" strokeWidth="2" />
            <polygon points="10,12 18,12 20,19 8,19" fill="#F8FAFC" />
            <rect x="0" y="33" width="28" height="5" rx="2" fill="#EA580C" stroke="#18181B" strokeWidth="1.8" />
          </g>

          {/* Wooden workbench / game crate being built on right */}
          <g transform="translate(136, 114)">
            <rect x="6" y="18" width="8" height="38" fill="#78350F" stroke="#18181B" strokeWidth="2" />
            <rect x="64" y="18" width="8" height="38" fill="#78350F" stroke="#18181B" strokeWidth="2" />
            {/* Tabletop beam */}
            <rect x="0" y="10" width="80" height="14" rx="3" fill="#D97706" stroke="#18181B" strokeWidth="2.4" />
            {/* Nail sticking out */}
            <rect x="20" y="2" width="4" height="10" fill="#CBD5E1" stroke="#18181B" strokeWidth="1.5" />
            <rect x="17" y="0" width="10" height="3.5" rx="1" fill="#E2E8F0" stroke="#18181B" strokeWidth="1.3" />
            {/* Blueprint roll */}
            <rect x="44" y="-2" width="26" height="12" rx="4" fill="#38BDF8" stroke="#18181B" strokeWidth="2" />
            <line x1="50" y1="4" x2="64" y2="4" stroke="#E0F2FE" strokeWidth="1.5" />
          </g>

          {/* Cartoon impact sparks at nail head */}
          <g className="animate-vf-spark" transform="translate(154, 112)">
            <path d="M0 0 L-8 -10 M2 -2 L10 -12 M4 2 L14 -2" stroke="#FDE047" strokeWidth="3" strokeLinecap="round" />
            <circle cx="0" cy="-14" r="3" fill="#F59E0B" />
          </g>

          {/* Builder character (Bob-the-Builder inspired: yellow hard hat, plaid shirt, blue overalls, red tool belt) */}
          <g transform="translate(62, 34)">
            {/* Boots */}
            <rect x="16" y="122" width="20" height="11" rx="4" fill="#451A03" stroke="#18181B" strokeWidth="2.2" />
            <rect x="42" y="122" width="20" height="11" rx="4" fill="#451A03" stroke="#18181B" strokeWidth="2.2" />

            {/* Blue overall legs */}
            <rect x="18" y="96" width="16" height="28" rx="4" fill="#2563EB" stroke="#18181B" strokeWidth="2.4" />
            <rect x="42" y="96" width="16" height="28" rx="4" fill="#2563EB" stroke="#18181B" strokeWidth="2.4" />

            {/* Warm plaid work shirt torso */}
            <rect x="16" y="52" width="44" height="46" rx="10" fill="#F59E0B" stroke="#18181B" strokeWidth="2.4" />
            <line x1="16" y1="66" x2="60" y2="66" stroke="#B45309" strokeWidth="2" />
            <line x1="16" y1="78" x2="60" y2="78" stroke="#B45309" strokeWidth="2" />

            {/* Blue denim overall bib & straps */}
            <path d="M22 52 L28 52 L28 70 L48 70 L48 52 L54 52 L56 98 L20 98 Z" fill="#2563EB" stroke="#18181B" strokeWidth="2.4" />
            <circle cx="25" cy="70" r="2.6" fill="#FACC15" />
            <circle cx="51" cy="70" r="2.6" fill="#FACC15" />

            {/* Red tool belt */}
            <rect x="16" y="88" width="44" height="9" rx="3" fill="#DC2626" stroke="#18181B" strokeWidth="2" />
            <rect x="33" y="87" width="10" height="11" rx="2" fill="#FACC15" stroke="#18181B" strokeWidth="1.8" />

            {/* Left stabilizing arm */}
            <path d="M18 62 L6 78 L16 86" stroke="#F59E0B" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="17" cy="86" r="5" fill="#F2B892" stroke="#18181B" strokeWidth="2" />

            {/* Animated Hammering Right Arm */}
            <g className={hammerClass}>
              <path d="M56 62 L76 58 L84 68" stroke="#F59E0B" strokeWidth="9.5" strokeLinecap="round" strokeLinejoin="round" />
              <circle cx="84" cy="68" r="5.2" fill="#F2B892" stroke="#18181B" strokeWidth="2" />
              {/* Wooden hammer handle */}
              <line x1="84" y1="68" x2="96" y2="42" stroke="#B45309" strokeWidth="5.5" strokeLinecap="round" />
              {/* Steel hammer head */}
              <path
                d="M84 34 L106 44 L102 52 L80 42 Z"
                fill="#94A3B8"
                stroke="#18181B"
                strokeWidth="2.2"
              />
            </g>

            {/* Cheerful head */}
            <g transform="translate(38, 34)">
              <circle cx="0" cy="0" r="18" fill="#F2B892" stroke="#18181B" strokeWidth="2.5" />
              {/* Friendly eyes & smile */}
              <circle cx="-4" cy="-1" r="2.3" fill="#18181B" />
              <circle cx="7" cy="-1" r="2.3" fill="#18181B" />
              <circle cx="1.5" cy="3" r="2.5" fill="#E09B72" />
              <path d="M-5 8 Q2 14 10 7" stroke="#18181B" strokeWidth="2.4" strokeLinecap="round" fill="none" />

              {/* Iconic bright yellow hard hat */}
              <path
                d="M-21 -5 C-20 -24 20 -24 21 -5 Z"
                fill="#FACC15"
                stroke="#18181B"
                strokeWidth="2.5"
              />
              <rect x="-24" y="-7" width="48" height="6" rx="3" fill="#EAB308" stroke="#18181B" strokeWidth="2.2" />
              <rect x="-5" y="-21" width="10" height="14" rx="3" fill="#FEF08A" opacity="0.7" />
            </g>
          </g>
        </svg>
      </div>

      {/* Animated hazard caution stripe along bottom */}
      <div className="absolute bottom-0 inset-x-0 h-3 vf-hazard-stripe border-t border-black/40" aria-hidden="true" />
    </div>
  );
};
