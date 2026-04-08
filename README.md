# Bricks & Balls — Arcade Layer Mini-Game

**v1.0.0** | React + Canvas + Vite

A Ballz-style brick breaker game built for the Arcade Layer platform.

## Quick Start

```bash
# Install dependencies
npm install

# Run dev server (standalone, no platform scripts needed)
npm run dev
# → Opens http://localhost:5173/games/bricks-balls/

# Build for production
npm run build
# → Output in dist/
```

## Deploy to Arcade

1. Build the project:
   ```bash
   npm run build
   ```

2. Copy `dist/` contents to the frontend repo:
   ```
   D:\projects\wryon\public\games\bricks-balls\
   ```

3. The built `index.html` loads platform scripts (shared-header, game-shell, etc.)
   via relative `../../js/` paths — they resolve correctly when served from
   `/public/games/bricks-balls/`.

4. Add to games dropdown in `game-shell.js` → `GAMES_LIST` array.

5. Add `bricks-balls` to `realm_game_economy` table in the database
   with credit cost and spin reward tiers.

## Architecture

```
src/
├── main.jsx              ← React entry point
├── App.jsx               ← Phase manager (start/playing/gameover)
├── game/
│   ├── engine.js         ← Pure game logic (no DOM, no React)
│   ├── renderer.js       ← Canvas drawing (no logic)
│   └── GameCanvas.jsx    ← Canvas mount + game loop + input
├── hooks/
│   └── useGameShell.js   ← GameShell credit/spin integration
├── ui/
│   ├── HUD.jsx           ← Round/balls/score display
│   ├── StartScreen.jsx   ← Credit cost + start button
│   └── GameOverScreen.jsx← Score + spins + play again
└── styles/
    └── game.css          ← All styles (CSS var fallbacks for dev)
```

### Separation of Concerns

- **engine.js** — Pure logic. No DOM. Receives dimensions, returns state.
  Could be unit tested without a browser.
- **renderer.js** — Pure drawing. Receives canvas context + state, draws.
  Swappable for a different renderer (WebGL, etc.)
- **GameCanvas.jsx** — Glue. Mounts canvas, runs rAF loop, routes input.
- **useGameShell.js** — Platform bridge. Talks to `window.GameShell`.
  Degrades gracefully when running standalone.

### GameShell Integration

The hook provides two main functions:

- `requestPlay()` — Checks credits, deducts cost, returns session token.
  Opens purchase modal on insufficient funds.
- `completeGame(stats)` — Reports score to server, receives validated spin count.
  Falls back to local tier calculation if server is unavailable.

In dev mode (no GameShell), both functions succeed immediately — the game
runs in "free mode" with no credit cost.

## Gameplay

- Aim by touching/clicking and dragging
- Release to fire all balls from the launch position
- Balls bounce off walls, ceiling, and bricks
- Each hit reduces a brick's HP by 1
- Collect green + orbs for extra balls
- New row of bricks descends each turn
- Game over when bricks reach the bottom row
- Score = 1 point per hit + 5 bonus per brick destroyed

## Future Ideas

- Brick special types (explosive, armored, split)
- Per-realm brick themes via CSS variables
- Leaderboard integration
- Sound effects
- Power-up variety (fire ball, laser, wider)
