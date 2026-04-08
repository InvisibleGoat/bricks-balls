// File: bricks-balls/src/game/engine.js
// Arcade Layer - Bricks & Balls Game Engine
// v1.0.0
//
// Pure game logic — no DOM, no React, no Canvas.
// Receives dimensions, returns state. Renderer draws it.
//
// Usage:
//   const engine = createEngine(width, height);
//   engine.startAiming();
//   engine.setAimAngle(angle);
//   engine.fire();
//   engine.tick(); // call every frame during 'firing' phase
//   engine.getState(); // read-only snapshot

// --- Constants ---
export const COLS = 7;
export const ROWS_VISIBLE = 9;
export const BALL_RADIUS = 6;
export const BALL_SPEED = 12;
export const BRICK_GAP = 2;
export const TOP_MARGIN = 8;
export const BOTTOM_BAR = 30;
export const POWERUP_RADIUS = 10;

// --- Brick color by max HP ---
export function getBrickColor(maxHp) {
  if (maxHp <= 5) return '#81b29a';
  if (maxHp <= 15) return '#4a6fa5';
  if (maxHp <= 30) return '#f2cc8f';
  if (maxHp <= 50) return '#e07a5f';
  if (maxHp <= 80) return '#c77dff';
  return '#ff6b6b';
}

// --- Row generation ---
function createRow(round, cols) {
  const row = [];
  const numBricks = Math.min(cols, Math.floor(2 + round * 0.4 + Math.random() * 2));

  // Pick random positions for bricks
  const positions = new Set();
  while (positions.size < numBricks) {
    positions.add(Math.floor(Math.random() * cols));
  }

  // Pick one empty slot for powerup
  const emptySlots = [];
  for (let i = 0; i < cols; i++) {
    if (!positions.has(i)) emptySlots.push(i);
  }
  const powerupCol = emptySlots.length > 0
    ? emptySlots[Math.floor(Math.random() * emptySlots.length)]
    : -1;

  for (let c = 0; c < cols; c++) {
    if (positions.has(c)) {
      const hp = Math.max(1, Math.floor(round * (0.6 + Math.random() * 0.8)));
      row.push({ type: 'brick', hp, maxHp: hp });
    } else if (c === powerupCol) {
      row.push({ type: 'powerup' });
    } else {
      row.push(null);
    }
  }
  return row;
}

// --- Engine factory ---
export function createEngine(width, height) {
  // Layout calculations
  const cellW = (width - BRICK_GAP * (COLS + 1)) / COLS;
  const cellH = cellW;
  const launchY = height - BOTTOM_BAR;

  // Game state
  const state = {
    grid: [],
    balls: [],
    ballCount: 1,
    launchX: width / 2,
    round: 1,
    score: 0,
    aimAngle: -Math.PI / 2,
    isAiming: false,
    phase: 'idle', // idle | aiming | firing | done
    firstLandX: null,
    particles: [],
    shakeTimer: 0,
  };

  // --- Initialize grid ---
  function init() {
    state.grid = [];
    for (let r = 0; r < 3; r++) {
      state.grid.push(createRow(r + 1, COLS));
    }
    state.balls = [];
    state.ballCount = 1;
    state.launchX = width / 2;
    state.round = 1;
    state.score = 0;
    state.aimAngle = -Math.PI / 2;
    state.isAiming = false;
    state.phase = 'aiming';
    state.firstLandX = null;
    state.particles = [];
    state.shakeTimer = 0;
  }

  // --- Aim ---
  function setAimAngle(angle) {
    // Clamp to upward-only
    if (angle > -0.08) angle = -0.08;
    if (angle < -Math.PI + 0.08) angle = -Math.PI + 0.08;
    state.aimAngle = angle;
  }

  function startAiming() {
    state.isAiming = true;
  }

  function stopAiming() {
    state.isAiming = false;
  }

  // --- Compute aim angle from screen coordinates ---
  function aimAt(x, y) {
    const dx = x - state.launchX;
    const dy = y - launchY;
    setAimAngle(Math.atan2(dy, dx));
  }

  // --- Fire ---
  function fire() {
    if (state.phase !== 'aiming') return;

    const dx = Math.cos(state.aimAngle) * BALL_SPEED;
    const dy = Math.sin(state.aimAngle) * BALL_SPEED;
    state.balls = [];
    state.firstLandX = null;

    for (let i = 0; i < state.ballCount; i++) {
      state.balls.push({
        x: state.launchX,
        y: launchY,
        dx,
        dy,
        active: i === 0,
        delay: i * 4,
        trail: [],
      });
    }
    state.phase = 'firing';
    state.isAiming = false;
  }

  // --- Tick (call once per frame during 'firing') ---
  function tick() {
    if (state.phase !== 'firing') return;

    let allDone = true;

    for (const ball of state.balls) {
      // Launch delay
      if (ball.delay > 0) {
        ball.delay--;
        if (ball.delay === 0) ball.active = true;
        allDone = false;
        continue;
      }
      if (!ball.active) continue;
      allDone = false;

      // Trail
      ball.trail.push({ x: ball.x, y: ball.y });
      if (ball.trail.length > 6) ball.trail.shift();

      // Move
      ball.x += ball.dx;
      ball.y += ball.dy;

      // Wall bounce
      if (ball.x - BALL_RADIUS < 0) {
        ball.x = BALL_RADIUS;
        ball.dx = Math.abs(ball.dx);
      }
      if (ball.x + BALL_RADIUS > width) {
        ball.x = width - BALL_RADIUS;
        ball.dx = -Math.abs(ball.dx);
      }

      // Ceiling bounce
      if (ball.y - BALL_RADIUS < TOP_MARGIN) {
        ball.y = TOP_MARGIN + BALL_RADIUS;
        ball.dy = Math.abs(ball.dy);
      }

      // Brick collision
      resolveBrickCollision(ball);

      // Floor — ball is done
      if (ball.y + BALL_RADIUS >= launchY) {
        ball.y = launchY;
        ball.active = false;
        if (state.firstLandX === null) {
          state.firstLandX = ball.x;
        }
      }
    }

    // Update particles
    updateParticles();

    // All balls landed?
    if (allDone && state.balls.length > 0) {
      endTurn();
    }
  }

  // --- Brick collision ---
  function resolveBrickCollision(ball) {
    const { grid } = state;
    for (let r = 0; r < grid.length && r < ROWS_VISIBLE; r++) {
      for (let c = 0; c < COLS; c++) {
        const cell = grid[r][c];
        if (!cell) continue;

        const bx = BRICK_GAP + c * (cellW + BRICK_GAP);
        const by = TOP_MARGIN + BRICK_GAP + r * (cellH + BRICK_GAP);

        // AABB vs circle
        const closestX = Math.max(bx, Math.min(ball.x, bx + cellW));
        const closestY = Math.max(by, Math.min(ball.y, by + cellH));
        const distX = ball.x - closestX;
        const distY = ball.y - closestY;
        const distSq = distX * distX + distY * distY;

        if (distSq < BALL_RADIUS * BALL_RADIUS) {
          if (cell.type === 'powerup') {
            grid[r][c] = null;
            state.ballCount++;
            spawnParticles(closestX, closestY, '#2ecc71', 6);
            continue;
          }

          // Hit brick
          cell.hp--;
          state.score += 1;
          spawnParticles(closestX, closestY, getBrickColor(cell.maxHp), 3);

          if (cell.hp <= 0) {
            grid[r][c] = null;
            state.score += 5;
            spawnParticles(bx + cellW / 2, by + cellH / 2, getBrickColor(cell.maxHp), 10);
            state.shakeTimer = 4;
          }

          // Bounce — resolve by smallest overlap axis
          const overlapX = BALL_RADIUS - Math.abs(distX);
          const overlapY = BALL_RADIUS - Math.abs(distY);
          if (overlapX < overlapY) {
            ball.dx = -ball.dx;
            ball.x += distX > 0 ? overlapX : -overlapX;
          } else {
            ball.dy = -ball.dy;
            ball.y += distY > 0 ? overlapY : -overlapY;
          }
          return; // one collision per frame per ball
        }
      }
    }
  }

  // --- End turn ---
  function endTurn() {
    // Move launch X to first ball's landing spot
    if (state.firstLandX !== null) {
      state.launchX = Math.max(
        BALL_RADIUS * 2,
        Math.min(width - BALL_RADIUS * 2, state.firstLandX)
      );
    }
    state.balls = [];

    // New row at top
    state.round++;
    state.grid.unshift(createRow(state.round, COLS));

    // Check game over — brick in overflow row
    if (state.grid.length > ROWS_VISIBLE) {
      const overflow = state.grid[ROWS_VISIBLE];
      if (overflow && overflow.some(cell => cell && cell.type === 'brick')) {
        state.phase = 'done';
        return;
      }
      state.grid = state.grid.slice(0, ROWS_VISIBLE);
    }

    state.phase = 'aiming';
  }

  // --- Particles ---
  function spawnParticles(x, y, color, count) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 1 + Math.random() * 3;
      state.particles.push({
        x, y,
        dx: Math.cos(angle) * speed,
        dy: Math.sin(angle) * speed,
        life: 20 + Math.random() * 15,
        maxLife: 35,
        color,
        size: 2 + Math.random() * 3,
      });
    }
  }

  function updateParticles() {
    for (let i = state.particles.length - 1; i >= 0; i--) {
      const p = state.particles[i];
      p.x += p.dx;
      p.y += p.dy;
      p.dy += 0.08; // gravity
      p.life--;
      if (p.life <= 0) state.particles.splice(i, 1);
    }
  }

  // --- Layout getters (for renderer) ---
  function getLayout() {
    return { width, height, cellW, cellH, launchY, cols: COLS, rowsVisible: ROWS_VISIBLE };
  }

  // --- Public API ---
  return {
    init,
    setAimAngle,
    startAiming,
    stopAiming,
    aimAt,
    fire,
    tick,
    getState: () => state,
    getLayout,
  };
}
