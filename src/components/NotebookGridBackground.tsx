import React, { useEffect, useRef } from 'react';
import { NOTEBOOK_GRID } from '../central';

interface TrailCell {
  col: number;
  row: number;
  alpha: number;
}

interface DustParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  alpha: number;
  size: number;
  active: boolean;
}

/**
 * Vegam Funtime Signature Background:
 * Dark kids math notebook page with an exact 5-square horizontal big square grid,
 * slightly faded square lines, faint inner sub-ticks, and smooth cursor movement animation.
 */
export const NotebookGridBackground: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const pointer = {
      x: width * 0.5,
      y: height * 0.35,
      smoothX: width * 0.5,
      smoothY: height * 0.35,
      active: false,
      lastCol: -1,
      lastRow: -1,
    };

    const trail: TrailCell[] = [];
    // Pre-allocated zero-GC particle pool
    const POOL_SIZE = 32;
    const particles: DustParticle[] = Array.from({ length: POOL_SIZE }, () => ({
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      alpha: 0,
      size: 2,
      active: false,
    }));
    let poolCursor = 0;

    const spawnDust = (x: number, y: number) => {
      if (reducedMotion) return;
      const p = particles[poolCursor];
      poolCursor = (poolCursor + 1) % POOL_SIZE;
      p.x = x + (Math.random() - 0.5) * 14;
      p.y = y + (Math.random() - 0.5) * 14;
      p.vx = (Math.random() - 0.5) * 28;
      p.vy = -12 - Math.random() * 24;
      p.alpha = 0.65;
      p.size = 1.6 + Math.random() * 2.2;
      p.active = true;
    };

    let lastSpawnMs = 0;

    const onPointerMove = (e: PointerEvent) => {
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.active = true;

      const squareSize = width / NOTEBOOK_GRID.horizontalSquares;
      const col = Math.floor(pointer.x / squareSize);
      const row = Math.floor(pointer.y / squareSize);

      if (col !== pointer.lastCol || row !== pointer.lastRow) {
        pointer.lastCol = col;
        pointer.lastRow = row;
        const existing = trail.find((t) => t.col === col && t.row === row);
        if (existing) {
          existing.alpha = 1;
        } else {
          trail.push({ col, row, alpha: 1 });
          if (trail.length > 14) trail.shift();
        }
      }

      const now = performance.now();
      if (now - lastSpawnMs > 38) {
        lastSpawnMs = now;
        spawnDust(pointer.x, pointer.y);
      }
    };

    const onPointerLeave = () => {
      pointer.active = false;
    };

    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerleave', onPointerLeave);

    let rafId = 0;
    let isRunning = false;
    let lastTime = performance.now();

    const drawFrame = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      // Exact 5 big squares horizontally across viewport
      const cols = NOTEBOOK_GRID.horizontalSquares;
      const squareSize = width / cols;
      const rows = Math.ceil(height / squareSize) + 1;

      // Smooth cursor interpolation
      const lerpFactor = reducedMotion ? 1 : 1 - Math.exp(-12 * dt);
      pointer.smoothX += (pointer.x - pointer.smoothX) * lerpFactor;
      pointer.smoothY += (pointer.y - pointer.smoothY) * lerpFactor;

      // Dark kids math notebook base paper
      ctx.fillStyle = '#0B1017';
      ctx.fillRect(0, 0, width, height);

      // Subtle radial cursor chalk lantern
      if (pointer.active) {
        const grad = ctx.createRadialGradient(
          pointer.smoothX,
          pointer.smoothY,
          8,
          pointer.smoothX,
          pointer.smoothY,
          squareSize * 1.15
        );
        grad.addColorStop(0, 'rgba(245, 158, 11, 0.13)');
        grad.addColorStop(0.55, 'rgba(56, 189, 248, 0.05)');
        grad.addColorStop(1, 'rgba(11, 16, 23, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, width, height);
      }

      // Draw fading hovered square trail
      for (let i = trail.length - 1; i >= 0; i--) {
        const cell = trail[i];
        cell.alpha -= dt * 1.15;
        if (cell.alpha <= 0) {
          trail.splice(i, 1);
          continue;
        }
        const x = cell.col * squareSize;
        const y = cell.row * squareSize;
        ctx.fillStyle = `rgba(56, 189, 248, ${0.075 * cell.alpha})`;
        ctx.fillRect(x + 1, y + 1, squareSize - 2, squareSize - 2);
      }

      // Active hovered square crisp highlight border
      if (pointer.active) {
        const activeCol = Math.floor(pointer.smoothX / squareSize);
        const activeRow = Math.floor(pointer.smoothY / squareSize);
        const ax = activeCol * squareSize;
        const ay = activeRow * squareSize;
        ctx.fillStyle = NOTEBOOK_GRID.hoverCellFill;
        ctx.fillRect(ax + 1, ay + 1, squareSize - 2, squareSize - 2);
        ctx.strokeStyle = NOTEBOOK_GRID.hoverBorderGlow;
        ctx.lineWidth = 1.5;
        ctx.strokeRect(ax + 0.75, ay + 0.75, squareSize - 1.5, squareSize - 1.5);
      }

      // Faint inner notebook sub-lines (2x2 subdivisions inside each big square)
      ctx.strokeStyle = NOTEBOOK_GRID.subTickColor;
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let c = 0; c < cols; c++) {
        const midX = Math.round(c * squareSize + squareSize * 0.5) + 0.5;
        ctx.moveTo(midX, 0);
        ctx.lineTo(midX, height);
      }
      for (let r = 0; r < rows; r++) {
        const midY = Math.round(r * squareSize + squareSize * 0.5) + 0.5;
        ctx.moveTo(0, midY);
        ctx.lineTo(width, midY);
      }
      ctx.stroke();

      // Primary 5-square horizontal big square math notebook lines (slightly faded)
      ctx.strokeStyle = NOTEBOOK_GRID.lineColor;
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      for (let c = 0; c <= cols; c++) {
        const x = Math.round(c * squareSize) + 0.5;
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
      }
      for (let r = 0; r <= rows; r++) {
        const y = Math.round(r * squareSize) + 0.5;
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
      }
      ctx.stroke();

      // Subtle kids-notebook left margin accent line (faded rose)
      const marginX = Math.round(squareSize * 0.24) + 0.5;
      ctx.strokeStyle = NOTEBOOK_GRID.marginLineColor;
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(marginX, 0);
      ctx.lineTo(marginX, height);
      ctx.stroke();

      // Interactive glowing crosshairs at grid intersections near cursor
      for (let c = 0; c <= cols; c++) {
        const ix = c * squareSize;
        for (let r = 0; r <= rows; r++) {
          const iy = r * squareSize;
          const dist = Math.hypot(pointer.smoothX - ix, pointer.smoothY - iy);
          const nearBoost = pointer.active ? Math.max(0, 1 - dist / (squareSize * 1.2)) : 0;
          const arm = 4 + nearBoost * 6;
          ctx.strokeStyle =
            nearBoost > 0.1
              ? `rgba(245, 158, 11, ${0.22 + nearBoost * 0.65})`
              : NOTEBOOK_GRID.intersectionColor;
          ctx.lineWidth = nearBoost > 0.2 ? 1.6 : 1;
          ctx.beginPath();
          ctx.moveTo(ix - arm, iy);
          ctx.lineTo(ix + arm, iy);
          ctx.moveTo(ix, iy - arm);
          ctx.lineTo(ix, iy + arm);
          ctx.stroke();
        }
      }

      // Chalk dust cursor particles
      let hasActiveParticles = false;
      for (let i = 0; i < POOL_SIZE; i++) {
        const p = particles[i];
        if (!p.active) continue;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.alpha -= dt * 1.4;
        if (p.alpha <= 0) {
          p.active = false;
          continue;
        }
        hasActiveParticles = true;
        ctx.fillStyle = `rgba(251, 191, 36, ${p.alpha * 0.8})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }

      // Subtle cursor crosshair reticle ring
      if (pointer.active && !reducedMotion) {
        ctx.strokeStyle = 'rgba(245, 158, 11, 0.5)';
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.arc(pointer.smoothX, pointer.smoothY, 12, 0, Math.PI * 2);
        ctx.stroke();
      }

      const pointerSettled =
        Math.abs(pointer.x - pointer.smoothX) < 0.4 &&
        Math.abs(pointer.y - pointer.smoothY) < 0.4;

      if (!pointerSettled || trail.length > 0 || hasActiveParticles) {
        rafId = window.requestAnimationFrame(drawFrame);
      } else {
        isRunning = false;
      }
    };

    const scheduleRender = () => {
      if (!isRunning) {
        isRunning = true;
        lastTime = performance.now();
        rafId = window.requestAnimationFrame(drawFrame);
      }
    };

    const onResize = () => {
      resize();
      scheduleRender();
    };

    const onMoveAndWake = (e: PointerEvent) => {
      onPointerMove(e);
      scheduleRender();
    };

    const onLeaveAndWake = () => {
      onPointerLeave();
      scheduleRender();
    };

    window.removeEventListener('resize', resize);
    window.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('pointerleave', onPointerLeave);
    window.addEventListener('resize', onResize);
    window.addEventListener('pointermove', onMoveAndWake, { passive: true });
    window.addEventListener('pointerleave', onLeaveAndWake);

    // Draw initial crisp 5-square grid once immediately
    scheduleRender();

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('pointermove', onMoveAndWake);
      window.removeEventListener('pointerleave', onLeaveAndWake);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      data-testid="notebook-grid-canvas"
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none z-0"
    />
  );
};
