// File: bricks-balls/src/game/GameCanvas.jsx
// Arcade Layer - Bricks & Balls Canvas Component
// v1.0.0
//
// Owns the <canvas> element, game loop, and pointer input.
// Delegates logic to engine.js and drawing to renderer.js.
// Reports stats and game-over events up to App.jsx.

import { useRef, useEffect, useCallback } from 'react';
import { createEngine } from './engine';
import { drawFrame } from './renderer';

export default function GameCanvas({ phase, onGameOver, onStatsUpdate }) {
  const canvasRef = useRef(null);
  const containerRef = useRef(null);
  const engineRef = useRef(null);
  const rafRef = useRef(null);
  const phaseRef = useRef(phase);

  // Keep phase ref in sync
  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  // --- Initialize engine when phase changes to 'playing' ---
  useEffect(() => {
    if (phase !== 'playing' || !containerRef.current || !canvasRef.current) return;

    const rect = containerRef.current.getBoundingClientRect();
    const W = Math.floor(rect.width);
    const H = Math.floor(rect.height);
    const dpr = window.devicePixelRatio || 1;
    const canvas = canvasRef.current;

    canvas.width = W * dpr;
    canvas.height = H * dpr;
    canvas.style.width = W + 'px';
    canvas.style.height = H + 'px';

    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const engine = createEngine(W, H);
    engine.init();
    engineRef.current = engine;

    // Report initial stats
    const s = engine.getState();
    onStatsUpdate({ score: s.score, round: s.round, ballCount: s.ballCount });

    // --- Game loop ---
    function loop() {
      rafRef.current = requestAnimationFrame(loop);
      const state = engine.getState();

      // Tick physics during firing
      if (state.phase === 'firing') {
        engine.tick();
      }

      // Also tick particles when aiming (they linger from last turn)
      if (state.phase === 'aiming' && state.particles.length > 0) {
        // Particles update is part of tick, but we only need particle decay
        for (let i = state.particles.length - 1; i >= 0; i--) {
          const p = state.particles[i];
          p.x += p.dx;
          p.y += p.dy;
          p.dy += 0.08;
          p.life--;
          if (p.life <= 0) state.particles.splice(i, 1);
        }
      }

      // Draw
      drawFrame(ctx, state, engine.getLayout());

      // Check phase transitions
      if (state.phase === 'aiming' && phaseRef.current === 'playing') {
        // Turn ended — update stats
        onStatsUpdate({ score: state.score, round: state.round, ballCount: state.ballCount });
      }

      if (state.phase === 'done' && phaseRef.current === 'playing') {
        // Game over
        onGameOver({ score: state.score, round: state.round, ballCount: state.ballCount });
      }
    }

    loop();

    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      engineRef.current = null;
    };
  }, [phase, onGameOver, onStatsUpdate]);

  // --- Resize handler ---
  useEffect(() => {
    function handleResize() {
      // On resize during play, we'd need to recreate the engine.
      // For now, games are short enough that this is rare.
      // A full implementation would serialize state, recreate engine, restore.
    }
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // --- Pointer input ---
  const getCanvasPos = useCallback((clientX, clientY) => {
    if (!canvasRef.current) return { x: 0, y: 0 };
    const rect = canvasRef.current.getBoundingClientRect();
    return {
      x: clientX - rect.left,
      y: clientY - rect.top,
    };
  }, []);

  const handlePointerDown = useCallback((e) => {
    const engine = engineRef.current;
    if (!engine || engine.getState().phase !== 'aiming') return;
    e.preventDefault();

    const touch = e.touches ? e.touches[0] : e;
    const pos = getCanvasPos(touch.clientX, touch.clientY);
    engine.aimAt(pos.x, pos.y);
    engine.startAiming();
  }, [getCanvasPos]);

  const handlePointerMove = useCallback((e) => {
    const engine = engineRef.current;
    if (!engine || !engine.getState().isAiming) return;
    e.preventDefault();

    const touch = e.touches ? e.touches[0] : e;
    const pos = getCanvasPos(touch.clientX, touch.clientY);
    engine.aimAt(pos.x, pos.y);
  }, [getCanvasPos]);

  const handlePointerUp = useCallback((e) => {
    const engine = engineRef.current;
    if (!engine || engine.getState().phase !== 'aiming' || !engine.getState().isAiming) return;
    if (e) e.preventDefault();

    engine.stopAiming();
    engine.fire();
  }, []);

  return (
    <div
      ref={containerRef}
      className="bb-canvas-container"
    >
      <canvas
        ref={canvasRef}
        onMouseDown={handlePointerDown}
        onMouseMove={handlePointerMove}
        onMouseUp={handlePointerUp}
        onMouseLeave={handlePointerUp}
        onTouchStart={handlePointerDown}
        onTouchMove={handlePointerMove}
        onTouchEnd={handlePointerUp}
      />
    </div>
  );
}
