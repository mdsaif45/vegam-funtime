import React, { useEffect, useRef } from 'react';
import { GENERATED_ASSETS } from '../central';
import {
  BIKE_TIERS,
  type BikeRaceState,
  type BikeRacer,
  type HighwayHazard,
} from '../game/bikeEngine';

export interface OnlineGhostRacer {
  id: string;
  name: string;
  bikeId: string;
  distance: number;
  x: number;
  speedMph: number;
}

export interface ThrottleJackCanvasProps {
  stateRef: React.MutableRefObject<BikeRaceState>;
  ghostsRef: React.MutableRefObject<OnlineGhostRacer[]>;
  phase: 'title' | 'playing' | 'paused' | 'gameover';
  renderVersion: number;
}

interface Particle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
}

const POOL_SIZE = 140;

export const ThrottleJackCanvas: React.FC<ThrottleJackCanvasProps> = ({
  stateRef,
  ghostsRef,
  phase,
  renderVersion,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<Particle[]>(
    Array.from({ length: POOL_SIZE }, () => ({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      life: 0,
      maxLife: 0.4,
      size: 3,
      color: '#FACC15',
    }))
  );
  const particleCursorRef = useRef(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastTime = performance.now();

    const spawnParticle = (
      x: number,
      y: number,
      vx: number,
      vy: number,
      size: number,
      color: string,
      maxLife = 0.36
    ) => {
      const pool = particlesRef.current;
      const p = pool[particleCursorRef.current];
      particleCursorRef.current = (particleCursorRef.current + 1) % POOL_SIZE;
      p.active = true;
      p.x = x;
      p.y = y;
      p.vx = vx;
      p.vy = vy;
      p.size = size;
      p.color = color;
      p.life = maxLife;
      p.maxLife = maxLife;
    };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(320, Math.floor(rect.width));
      const h = Math.max(240, Math.floor(rect.height));
      if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
        canvas.width = Math.floor(w * dpr);
        canvas.height = Math.floor(h * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    // Perspective projection helper: maps road-relative longitudinal distance (relMeters)
    // and lateral lane position (-1..+1) onto screen coordinates.
    const projectPoint = (
      relMeters: number,
      laneX: number,
      w: number,
      h: number,
      horizonY: number,
      roadBottomY: number,
      curveOffset: number
    ) => {
      // Visible depth: -14m (behind player) to +150m (horizon)
      const clampedRel = Math.max(-14, Math.min(155, relMeters));
      // t = 0 at horizon (+155m), t = 1 at bottom of screen (-14m)
      const normDist = (clampedRel + 14) / 169; // 0 near camera, 1 at horizon
      // Non-linear perspective depth curve for authentic 3D road feel
      const depth = Math.pow(1 - normDist, 2.05);
      const y = horizonY + depth * (roadBottomY - horizonY);
      const scale = 0.14 + depth * 0.98;
      const roadHalfWidth = (w * 0.045) + depth * (w * 0.37);
      const curveShift = curveOffset * Math.pow(1 - depth, 2.2) * w * 0.14;
      const centerX = w * 0.5 + curveShift;
      const x = centerX + laneX * roadHalfWidth;
      return { x, y, scale, depth, roadHalfWidth, centerX };
    };

    const drawBikeSprite = (
      racer: BikeRacer,
      sx: number,
      sy: number,
      scale: number,
      isHijackTarget: boolean,
      nowSec: number
    ) => {
      const spec = BIKE_TIERS[racer.bikeId];
      const lean = Math.max(-0.28, Math.min(0.28, racer.vx * 0.16));
      const isLeaping = racer.state === 'hijackLeap';
      const isWrecked = racer.state === 'wrecked';
      const isHitFlash = racer.hitFlashTimer > 0;
      const jumpLift = isLeaping ? Math.sin((1 - racer.stateTimer / 0.45) * Math.PI) * 44 * scale : 0;

      ctx.save();
      ctx.translate(sx, sy - jumpLift);
      ctx.scale(scale, scale);

      // Ground shadow
      ctx.fillStyle = 'rgba(0, 0, 0, 0.48)';
      ctx.beginPath();
      ctx.ellipse(0, 12 + jumpLift * 0.35, 22, 9, 0, 0, Math.PI * 2);
      ctx.fill();

      if (isWrecked) {
        ctx.rotate(Math.sin(nowSec * 16) * 0.75);
        ctx.globalAlpha = 0.72;
      } else {
        ctx.rotate(lean);
      }

      // Nitro exhaust flames
      if (racer.state === 'nitro' || isLeaping) {
        const flicker = 16 + Math.sin(nowSec * 55) * 8;
        const grad = ctx.createLinearGradient(0, 12, 0, 12 + flicker + 22);
        grad.addColorStop(0, '#D9F99D');
        grad.addColorStop(0.4, '#84CC16');
        grad.addColorStop(1, 'rgba(132, 204, 22, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(-7, 14);
        ctx.lineTo(7, 14);
        ctx.lineTo(0, 14 + flicker + 24);
        ctx.closePath();
        ctx.fill();
      }

      // Rear fat tire
      ctx.fillStyle = '#0B0D12';
      ctx.beginPath();
      ctx.roundRect(-8, -2, 16, 22, 5);
      ctx.fill();
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Twin exhaust pipes
      ctx.fillStyle = '#64748B';
      ctx.fillRect(-13, 3, 4, 13);
      ctx.fillRect(9, 3, 4, 13);

      // Fairing & Chassis body
      ctx.fillStyle = isHitFlash ? '#FFFFFF' : spec.color;
      ctx.beginPath();
      ctx.moveTo(-14, -18);
      ctx.lineTo(0, -34);
      ctx.lineTo(14, -18);
      ctx.lineTo(11, 8);
      ctx.lineTo(-11, 8);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#09090B';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Center racing stripe & headlight cowl
      ctx.fillStyle = isHitFlash ? '#FFFFFF' : spec.accent;
      ctx.beginPath();
      ctx.moveTo(-4, -28);
      ctx.lineTo(4, -28);
      ctx.lineTo(6, -8);
      ctx.lineTo(-6, -8);
      ctx.closePath();
      ctx.fill();

      // Handlebars
      ctx.strokeStyle = '#CBD5E1';
      ctx.lineWidth = 3.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-18, -16);
      ctx.lineTo(18, -16);
      ctx.stroke();

      // Rider torso & leather jacket
      ctx.fillStyle = racer.isPlayer ? '#1E293B' : '#271721';
      ctx.beginPath();
      ctx.ellipse(0, -8, 12, 11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = racer.isPlayer ? '#84CC16' : '#F97316';
      ctx.lineWidth = 1.8;
      ctx.stroke();

      // Rider helmet + visor
      ctx.fillStyle = isHitFlash ? '#FFFFFF' : racer.isPlayer ? '#84CC16' : spec.accent;
      ctx.beginPath();
      ctx.arc(0, -18, 9.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#09090B';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Glowing tail brake light
      ctx.fillStyle = '#EF4444';
      ctx.fillRect(-6, 7, 12, 3.5);

      // Combat Weapon Swing Arc
      if (racer.state === 'attackLeft' || racer.state === 'attackRight') {
        const dir = racer.state === 'attackLeft' ? -1 : 1;
        ctx.save();
        ctx.strokeStyle = racer.bikeId === 'apex-phantom' ? '#38BDF8' : '#FACC15';
        ctx.lineWidth = 5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(dir * 10, -10, 32, dir === -1 ? Math.PI * 0.65 : -Math.PI * 0.35, dir === -1 ? Math.PI * 1.4 : Math.PI * 0.4);
        ctx.stroke();

        // Weapon silhouette (chain/bat/baton)
        ctx.strokeStyle = '#F8FAFC';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(dir * 10, -12);
        ctx.lineTo(dir * 42, -18);
        ctx.stroke();
        ctx.restore();
      }

      // Rival Brawler Telegraphed Windup Warning!
      if (racer.state === 'windup' && !racer.isPlayer) {
        const dir = racer.windupSide === 'left' ? -1 : 1;
        const pulse = 0.55 + Math.sin(nowSec * 36) * 0.45;
        ctx.save();
        ctx.strokeStyle = `rgba(249, 115, 22, ${pulse})`;
        ctx.lineWidth = 4;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.arc(dir * 14, -10, 34, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = '#F97316';
        ctx.font = '900 16px "Antonio", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('!', dir * 24, -26);
        ctx.restore();
      }

      // Hijack shockwave ring on player leap
      if (isLeaping) {
        ctx.strokeStyle = '#84CC16';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(0, -10, 38, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.restore();

      // Overhead HUD markers (un-rotated for crisp readability)
      if (!racer.isPlayer && !isWrecked && scale > 0.32) {
        ctx.save();
        const topY = sy - 48 * scale;
        // Rival name & bike tier label
        ctx.font = `700 ${Math.max(10, Math.round(12 * scale))}px "DM Sans", sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillStyle = 'rgba(14, 11, 18, 0.84)';
        const label = `${racer.name} · T${spec.tier}`;
        const tw = ctx.measureText(label).width + 10;
        ctx.beginPath();
        ctx.roundRect(sx - tw / 2, topY - 12, tw, 16, 4);
        ctx.fill();
        ctx.fillStyle = spec.accent;
        ctx.fillText(label, sx, topY);

        // Armor bar
        const barW = 48 * scale;
        const barH = 5 * scale;
        const pct = Math.max(0, Math.min(1, racer.armor / racer.maxArmor));
        ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
        ctx.fillRect(sx - barW / 2, topY + 6, barW, barH);
        ctx.fillStyle = pct <= 0.55 ? '#84CC16' : '#F97316';
        ctx.fillRect(sx - barW / 2, topY + 6, barW * pct, barH);

        // Pulsing JACK! [E] hijack lock-on reticle
        if (isHijackTarget) {
          const pulse = 1 + Math.sin(nowSec * 14) * 0.1;
          ctx.translate(sx, topY - 26);
          ctx.scale(pulse, pulse);
          ctx.fillStyle = '#84CC16';
          ctx.beginPath();
          ctx.roundRect(-42, -13, 84, 24, 6);
          ctx.fill();
          ctx.strokeStyle = '#0E0B12';
          ctx.lineWidth = 2;
          ctx.stroke();
          ctx.fillStyle = '#0E0B12';
          ctx.font = '800 13px "Antonio", sans-serif';
          ctx.fillText('JACK BIKE [E]', 0, 4);
        }
        ctx.restore();
      }
    };

    const drawHazard = (
      hz: HighwayHazard,
      sx: number,
      sy: number,
      scale: number,
      nowSec: number
    ) => {
      ctx.save();
      ctx.translate(sx, sy);
      ctx.scale(scale, scale);

      if (hz.kind === 'boost') {
        // Glowing Acid Lime Nitro Boost Chevrons flat on asphalt
        const pulse = 0.65 + Math.sin(nowSec * 12) * 0.35;
        ctx.fillStyle = hz.triggered ? 'rgba(132, 204, 22, 0.18)' : `rgba(132, 204, 22, ${pulse * 0.34})`;
        ctx.beginPath();
        ctx.roundRect(-34, -18, 68, 36, 6);
        ctx.fill();
        ctx.strokeStyle = '#84CC16';
        ctx.lineWidth = 3;
        for (let i = -1; i <= 1; i++) {
          const cy = i * 9;
          ctx.beginPath();
          ctx.moveTo(-22, cy + 5);
          ctx.lineTo(0, cy - 6);
          ctx.lineTo(22, cy + 5);
          ctx.stroke();
        }
      } else {
        // Traffic Sedan or Heavy Semi-Truck
        const w = hz.kind === 'truck' ? 68 : 52;
        const h = hz.kind === 'truck' ? 54 : 34;
        // Shadow
        ctx.fillStyle = 'rgba(0,0,0,0.52)';
        ctx.beginPath();
        ctx.roundRect(-w / 2 + 4, -h / 2 + 8, w, h, 6);
        ctx.fill();

        // Chassis body
        ctx.fillStyle = hz.color;
        ctx.beginPath();
        ctx.roundRect(-w / 2, -h / 2, w, h, 7);
        ctx.fill();
        ctx.strokeStyle = '#09090B';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Roof / Windshield
        ctx.fillStyle = hz.kind === 'truck' ? '#E2E8F0' : '#0F172A';
        ctx.beginPath();
        ctx.roundRect(-w * 0.38, -h * 0.36, w * 0.76, h * 0.56, 4);
        ctx.fill();

        // Bright red taillights
        ctx.fillStyle = '#EF4444';
        ctx.fillRect(-w / 2 + 5, h / 2 - 7, 11, 5);
        ctx.fillRect(w / 2 - 16, h / 2 - 7, 11, 5);
      }

      ctx.restore();
    };

    const drawFrame = (nowMs: number) => {
      const dt = Math.min((nowMs - lastTime) / 1000, 0.05);
      lastTime = nowMs;
      const nowSec = nowMs / 1000;

      const state = stateRef.current;
      const rect = canvas.getBoundingClientRect();
      const w = Math.max(320, rect.width);
      const h = Math.max(240, rect.height);
      const horizonY = h * 0.34;
      const roadBottomY = h * 1.03;

      ctx.clearRect(0, 0, w, h);
      ctx.save();

      // Camera shake from hits, crashes, and mid-race hijacks
      if (state.shakeTrauma > 0.01) {
        const mag = state.shakeTrauma * state.shakeTrauma * 14;
        ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
      }

      // 1. Seamless fade from twilight canyon sky image into desert floor
      const horizonFade = ctx.createLinearGradient(0, horizonY - 36, 0, horizonY + 14);
      horizonFade.addColorStop(0, 'rgba(26, 17, 26, 0)');
      horizonFade.addColorStop(1, '#27151C');
      ctx.fillStyle = horizonFade;
      ctx.fillRect(0, horizonY - 36, w, 50);

      // 2. Desert Canyon Floor below horizon
      const desertGrad = ctx.createLinearGradient(0, horizonY, 0, h);
      desertGrad.addColorStop(0, '#27151C');
      desertGrad.addColorStop(0.45, '#1D1219');
      desertGrad.addColorStop(1, '#120C14');
      ctx.fillStyle = desertGrad;
      ctx.fillRect(0, horizonY, w, h - horizonY);

      // Gentle canyon highway bend based on player distance
      const curveOffset = Math.sin(state.player.distance * 0.0055) * 0.72;

      // 3. Perspective 4-Lane Asphalt Highway Strip Segments
      const strips = 22;
      const scrollBase = state.player.distance;
      for (let i = strips - 1; i >= 0; i--) {
        const dNear = (i / strips) * 155 - 14;
        const dFar = ((i + 1) / strips) * 155 - 14;
        const pNear = projectPoint(dNear, 0, w, h, horizonY, roadBottomY, curveOffset);
        const pFar = projectPoint(dFar, 0, w, h, horizonY, roadBottomY, curveOffset);

        const worldStrip = Math.floor((scrollBase + dNear) / 14);
        const alt = ((worldStrip % 2) + 2) % 2 === 0;

        // Canyon dirt shoulder
        const shoulderNear = pNear.roadHalfWidth * 1.18;
        const shoulderFar = pFar.roadHalfWidth * 1.18;
        ctx.fillStyle = alt ? '#2D1A18' : '#231415';
        ctx.beginPath();
        ctx.moveTo(pFar.centerX - shoulderFar, pFar.y);
        ctx.lineTo(pFar.centerX + shoulderFar, pFar.y);
        ctx.lineTo(pNear.centerX + shoulderNear, pNear.y + 1);
        ctx.lineTo(pNear.centerX - shoulderNear, pNear.y + 1);
        ctx.closePath();
        ctx.fill();

        // Main dark asphalt surface
        ctx.fillStyle = alt ? '#1B1A24' : '#16151E';
        ctx.beginPath();
        ctx.moveTo(pFar.centerX - pFar.roadHalfWidth, pFar.y);
        ctx.lineTo(pFar.centerX + pFar.roadHalfWidth, pFar.y);
        ctx.lineTo(pNear.centerX + pNear.roadHalfWidth, pNear.y + 1);
        ctx.lineTo(pNear.centerX - pNear.roadHalfWidth, pNear.y + 1);
        ctx.closePath();
        ctx.fill();

        // Racing rumble curbs (orange & slate)
        const curbWFar = Math.max(2, pFar.roadHalfWidth * 0.055);
        const curbWNear = Math.max(3, pNear.roadHalfWidth * 0.055);
        ctx.fillStyle = alt ? '#F97316' : '#334155';
        // Left curb
        ctx.beginPath();
        ctx.moveTo(pFar.centerX - pFar.roadHalfWidth - curbWFar, pFar.y);
        ctx.lineTo(pFar.centerX - pFar.roadHalfWidth, pFar.y);
        ctx.lineTo(pNear.centerX - pNear.roadHalfWidth, pNear.y + 1);
        ctx.lineTo(pNear.centerX - pNear.roadHalfWidth - curbWNear, pNear.y + 1);
        ctx.closePath();
        ctx.fill();
        // Right curb
        ctx.beginPath();
        ctx.moveTo(pFar.centerX + pFar.roadHalfWidth, pFar.y);
        ctx.lineTo(pFar.centerX + pFar.roadHalfWidth + curbWFar, pFar.y);
        ctx.lineTo(pNear.centerX + pNear.roadHalfWidth + curbWNear, pNear.y + 1);
        ctx.lineTo(pNear.centerX + pNear.roadHalfWidth, pNear.y + 1);
        ctx.closePath();
        ctx.fill();

        // Dashed lane stripes (center amber double + outer white)
        if (alt) {
          const laneFractions = [-0.46, 0, 0.46];
          for (const lf of laneFractions) {
            const lwFar = Math.max(1, pFar.roadHalfWidth * (lf === 0 ? 0.025 : 0.016));
            const lwNear = Math.max(2, pNear.roadHalfWidth * (lf === 0 ? 0.025 : 0.016));
            ctx.fillStyle = lf === 0 ? 'rgba(250, 204, 21, 0.72)' : 'rgba(226, 232, 240, 0.36)';
            ctx.beginPath();
            ctx.moveTo(pFar.centerX + lf * pFar.roadHalfWidth - lwFar, pFar.y);
            ctx.lineTo(pFar.centerX + lf * pFar.roadHalfWidth + lwFar, pFar.y);
            ctx.lineTo(pNear.centerX + lf * pNear.roadHalfWidth + lwNear, pNear.y + 1);
            ctx.lineTo(pNear.centerX + lf * pNear.roadHalfWidth - lwNear, pNear.y + 1);
            ctx.closePath();
            ctx.fill();
          }
        }
      }

      // 4. Checkered Finish Gantry when approaching finishDistance
      const distToFinish = state.finishDistance - state.player.distance;
      if (distToFinish > -10 && distToFinish < 150) {
        const pf = projectPoint(distToFinish, 0, w, h, horizonY, roadBottomY, curveOffset);
        const gantryH = 96 * pf.scale;
        ctx.fillStyle = '#F8FAFC';
        ctx.fillRect(pf.centerX - pf.roadHalfWidth, pf.y - gantryH, 10 * pf.scale, gantryH);
        ctx.fillRect(pf.centerX + pf.roadHalfWidth - 10 * pf.scale, pf.y - gantryH, 10 * pf.scale, gantryH);
        // Banner
        ctx.fillStyle = '#0E0B12';
        ctx.fillRect(pf.centerX - pf.roadHalfWidth, pf.y - gantryH, pf.roadHalfWidth * 2, 24 * pf.scale);
        ctx.fillStyle = '#84CC16';
        ctx.font = `800 ${Math.max(10, Math.round(18 * pf.scale))}px "Antonio", sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillText('FINISH LINE', pf.centerX, pf.y - gantryH + 18 * pf.scale);
      }

      // 5. Painter's Algorithm Depth-Sorted Draw List (Hazards, Online Ghosts, Rivals, Player)
      type DrawItem = { relDist: number; draw: () => void };
      const drawList: DrawItem[] = [];

      for (const hz of state.hazards) {
        const rel = hz.distance - state.player.distance;
        if (rel < -12 || rel > 152) continue;
        drawList.push({
          relDist: rel,
          draw: () => {
            const p = projectPoint(rel, hz.x, w, h, horizonY, roadBottomY, curveOffset);
            drawHazard(hz, p.x, p.y, p.scale, nowSec);
          },
        });
      }

      for (const ghost of ghostsRef.current) {
        const rel = ghost.distance - state.player.distance;
        if (rel < -12 || rel > 152) continue;
        drawList.push({
          relDist: rel,
          draw: () => {
            const p = projectPoint(rel, ghost.x, w, h, horizonY, roadBottomY, curveOffset);
            ctx.save();
            ctx.globalAlpha = 0.65;
            ctx.translate(p.x, p.y);
            ctx.scale(p.scale, p.scale);
            ctx.fillStyle = '#38BDF8';
            ctx.beginPath();
            ctx.moveTo(0, -30);
            ctx.lineTo(14, 10);
            ctx.lineTo(-14, 10);
            ctx.closePath();
            ctx.fill();
            ctx.font = '700 11px "DM Sans", sans-serif';
            ctx.textAlign = 'center';
            ctx.fillStyle = '#E0F2FE';
            ctx.fillText(ghost.name, 0, -36);
            ctx.restore();
          },
        });
      }

      for (const rival of state.rivals) {
        const rel = rival.distance - state.player.distance;
        if (rel < -12 || rel > 152) continue;
        const isTarget = state.hijackCandidateId === rival.id;
        drawList.push({
          relDist: rel,
          draw: () => {
            const p = projectPoint(rel, rival.x, w, h, horizonY, roadBottomY, curveOffset);
            drawBikeSprite(rival, p.x, p.y, p.scale, isTarget, nowSec);
          },
        });
      }

      // Player bike sits near bottom foreground (relDist = 0)
      drawList.push({
        relDist: 0,
        draw: () => {
          const p = projectPoint(0, state.player.x, w, h, horizonY, roadBottomY, curveOffset);
          drawBikeSprite(state.player, p.x, p.y, p.scale * 1.12, false, nowSec);

          // Spawn live particles when playing
          if (phase === 'playing') {
            if (state.player.state === 'nitro') {
              spawnParticle(
                p.x + (Math.random() - 0.5) * 14,
                p.y + 18,
                (Math.random() - 0.5) * 55,
                160 + Math.random() * 90,
                4 + Math.random() * 3,
                '#84CC16',
                0.26
              );
            } else if (Math.random() < 0.45) {
              spawnParticle(
                p.x + (Math.random() - 0.5) * 10,
                p.y + 18,
                (Math.random() - 0.5) * 30,
                95 + Math.random() * 55,
                2.5,
                '#F97316',
                0.22
              );
            }
            if (state.player.state === 'hijackLeap') {
              spawnParticle(
                p.x + (Math.random() - 0.5) * 40,
                p.y - 10,
                (Math.random() - 0.5) * 180,
                (Math.random() - 0.5) * 160,
                5,
                '#FACC15',
                0.35
              );
            }
          }
        },
      });

      // Far-to-near sort
      drawList.sort((a, b) => b.relDist - a.relDist);
      for (const item of drawList) {
        item.draw();
      }

      // 6. Pooled Particles & Nitro Speed Lines
      const pool = particlesRef.current;
      for (let i = 0; i < POOL_SIZE; i++) {
        const p = pool[i];
        if (!p.active) continue;
        p.life -= dt;
        if (p.life <= 0) {
          p.active = false;
          continue;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      if (state.player.state === 'nitro' && phase === 'playing') {
        ctx.strokeStyle = 'rgba(132, 204, 22, 0.28)';
        ctx.lineWidth = 2;
        for (let i = 0; i < 8; i++) {
          const sx = ((i * 197 + nowMs * 0.4) % w);
          const sy = horizonY + ((i * 89 + nowMs * 0.9) % (h - horizonY));
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.lineTo(sx + (sx - w / 2) * 0.08, sy + 42);
          ctx.stroke();
        }
      }

      ctx.restore();

      if (phase === 'playing') {
        rafId = window.requestAnimationFrame(drawFrame);
      }
    };

    if (phase === 'playing') {
      rafId = window.requestAnimationFrame(drawFrame);
    } else {
      drawFrame(performance.now());
    }

    return () => {
      window.removeEventListener('resize', resize);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [phase, renderVersion, stateRef, ghostsRef]);

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#0E0B12]">
      <img
        src={GENERATED_ASSETS.throttleJackBackdrop}
        alt=""
        aria-hidden="true"
        referrerPolicy="no-referrer"
        className="pointer-events-none absolute top-0 left-0 w-full h-[42%] object-cover object-center opacity-90"
      />
      <canvas
        ref={canvasRef}
        aria-label="Throttle Jack canyon highway combat arena"
        className="relative z-10 block h-full w-full"
      />
    </div>
  );
};
