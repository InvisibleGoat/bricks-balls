// File: bricks-balls/src/game/renderer.js
// Arcade Layer - Bricks & Balls Canvas Renderer
// v1.0.0
//
// Pure drawing functions. No game logic, no DOM manipulation.
// Receives canvas context, game state, and layout — draws everything.

import {
  COLS, ROWS_VISIBLE, BALL_RADIUS, BRICK_GAP,
  TOP_MARGIN, POWERUP_RADIUS, getBrickColor,
} from './engine';

// --- Performance detection ---
const isMobile = typeof window !== 'undefined' && (
  ('ontouchstart' in window) || (navigator.maxTouchPoints > 0)
) && window.innerWidth <= 768;

// --- Draw full frame ---
export function drawFrame(ctx, state, layout) {
  const { width: W, height: H, cellW, cellH, launchY } = layout;

  // Screen shake offset
  let sx = 0, sy = 0;
  if (state.shakeTimer > 0) {
    sx = (Math.random() - 0.5) * 4;
    sy = (Math.random() - 0.5) * 4;
    state.shakeTimer--;
  }

  ctx.save();
  ctx.translate(sx, sy);

  // --- Background ---
  ctx.fillStyle = '#1a1e2e';
  ctx.fillRect(-5, -5, W + 10, H + 10);

  // Subtle grid lines
  ctx.strokeStyle = 'rgba(255,255,255,0.02)';
  ctx.lineWidth = 0.5;
  for (let c = 0; c <= COLS; c++) {
    const gx = BRICK_GAP + c * (cellW + BRICK_GAP);
    ctx.beginPath();
    ctx.moveTo(gx, TOP_MARGIN);
    ctx.lineTo(gx, launchY - 10);
    ctx.stroke();
  }

  // Death line
  const deathY = TOP_MARGIN + ROWS_VISIBLE * (cellH + BRICK_GAP);
  ctx.strokeStyle = 'rgba(255, 80, 80, 0.2)';
  ctx.lineWidth = 1;
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.moveTo(0, deathY);
  ctx.lineTo(W, deathY);
  ctx.stroke();
  ctx.setLineDash([]);

  // --- Bricks ---
  drawBricks(ctx, state, layout);

  // --- Particles ---
  drawParticles(ctx, state);

  // --- Balls ---
  drawBalls(ctx, state, layout);

  // --- Launch marker + ball count ---
  drawLaunchMarker(ctx, state, layout);

  // --- Aim line ---
  if (state.phase === 'aiming' && state.isAiming) {
    drawAimLine(ctx, state, layout);
  }

  ctx.restore();
}

// --- Bricks ---
function drawBricks(ctx, state, layout) {
  const { cellW, cellH } = layout;
  const { grid, round } = state;

  for (let r = 0; r < grid.length && r < ROWS_VISIBLE; r++) {
    for (let c = 0; c < COLS; c++) {
      const cell = grid[r][c];
      if (!cell) continue;

      const bx = BRICK_GAP + c * (cellW + BRICK_GAP);
      const by = TOP_MARGIN + BRICK_GAP + r * (cellH + BRICK_GAP);

      if (cell.type === 'powerup') {
        drawPowerup(ctx, bx + cellW / 2, by + cellH / 2);
        continue;
      }

      // Brick body
      const color = getBrickColor(cell.maxHp);
      const alpha = Math.min(1, 0.5 + (cell.hp / Math.max(1, round)) * 0.5);
      ctx.globalAlpha = alpha;

      roundRect(ctx, bx, by, cellW, cellH, 4);
      ctx.fillStyle = color;
      ctx.fill();

      // Top highlight
      ctx.fillStyle = 'rgba(255,255,255,0.1)';
      ctx.fillRect(bx + 2, by + 2, cellW - 4, cellH * 0.35);

      ctx.globalAlpha = 1;

      // HP text
      ctx.fillStyle = '#fff';
      ctx.font = `bold ${Math.min(14, cellW * 0.35)}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(cell.hp, bx + cellW / 2, by + cellH / 2 + 1);
    }
  }
}

// --- Powerup orb ---
function drawPowerup(ctx, cx, cy) {
  ctx.save();
  if (!isMobile) {
    ctx.shadowColor = 'rgba(46, 204, 113, 0.5)';
    ctx.shadowBlur = 10;
  }
  ctx.fillStyle = '#2ecc71';
  ctx.beginPath();
  ctx.arc(cx, cy, POWERUP_RADIUS, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;

  ctx.fillStyle = '#fff';
  ctx.font = `bold ${POWERUP_RADIUS}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('+', cx, cy + 1);
  ctx.restore();
}

// --- Particles ---
function drawParticles(ctx, state) {
  for (const p of state.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size * (p.life / p.maxLife), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

// --- Balls ---
function drawBalls(ctx, state) {
  for (const ball of state.balls) {
    if (!ball.active && ball.delay > 0) continue;

    // Trail
    for (let i = 0; i < ball.trail.length; i++) {
      const t = ball.trail[i];
      ctx.fillStyle = 'rgba(100, 200, 255, 0.15)';
      ctx.globalAlpha = (i / ball.trail.length) * 0.3;
      ctx.beginPath();
      ctx.arc(t.x, t.y, BALL_RADIUS * 0.6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    if (ball.active) {
      ctx.save();
      if (!isMobile) {
        ctx.shadowColor = 'rgba(100, 200, 255, 0.5)';
        ctx.shadowBlur = 8;
      }
      ctx.fillStyle = '#64c8ff';
      ctx.beginPath();
      ctx.arc(ball.x, ball.y, BALL_RADIUS, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
}

// --- Launch marker ---
function drawLaunchMarker(ctx, state, layout) {
  if (state.phase !== 'aiming' && state.phase !== 'firing') return;

  ctx.fillStyle = '#64c8ff';
  ctx.beginPath();
  ctx.arc(state.launchX, layout.launchY, BALL_RADIUS, 0, Math.PI * 2);
  ctx.fill();

  // Ball count badge
  if (state.ballCount > 1) {
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.beginPath();
    ctx.arc(state.launchX, layout.launchY - 16, 10, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#fff';
    ctx.font = 'bold 10px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`x${state.ballCount}`, state.launchX, layout.launchY - 15);
  }
}

// --- Aim line (dotted) ---
function drawAimLine(ctx, state, layout) {
  const { aimAngle, launchX } = state;
  const { width: W, launchY } = layout;

  for (let d = 1; d <= 20; d++) {
    const dx = Math.cos(aimAngle) * 16 * d;
    const dy = Math.sin(aimAngle) * 16 * d;
    const px = launchX + dx;
    const py = launchY + dy;
    if (py < TOP_MARGIN || px < 0 || px > W) break;

    ctx.fillStyle = 'rgba(100, 200, 255, 0.6)';
    ctx.globalAlpha = 1 - (d / 20) * 0.7;
    ctx.beginPath();
    ctx.arc(px, py, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

// --- Util: rounded rect path ---
function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}
