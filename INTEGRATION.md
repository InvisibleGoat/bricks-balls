# Bricks & Balls — Integration Guide
# v1.0.0

This document lists the exact patches needed to wire the game into the
Arcade Layer platform. Each section shows the file, where to add the code,
and the exact snippet.

---

## 1. game-shell.js → GAMES_LIST

Add the bricks-balls entry to the array. Place it after minesweeper:

```js
// In game-shell.js → GAMES_LIST array, after the minesweeper entry:

{ id: 'bricks-balls', name: 'Bricks & Balls', icon: '🧱', path: '/games/bricks-balls/index.html', available: true },
```

---

## 2. shared-header.js → CONFIG.games

Add the nav entry so it shows in the header games dropdown:

```js
// In shared-header.js → CONFIG.games array, after Whale Maker:

{ name: 'Bricks & Balls', icon: '/images/icons/icon-bricks.png', href: '/games/bricks-balls/index.html', description: 'Smash the bricks' },
```

NOTE: You'll need a game icon at /images/icons/icon-bricks.png.
For now you can use the emoji fallback by omitting the icon field,
or use a placeholder SVG.

---

## 3. games.html → Game Card

Add a card in the game grid. Place after the Whale Maker card:

```html
<!-- Bricks & Balls -->
<a href="/games/bricks-balls/index.html" class="game-card featured">
    <div class="game-card-icon-container">
        <img src="/images/icons/icon-bricks.png" 
             alt="Bricks & Balls" 
             class="game-card-icon"
             onerror="this.src='data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 100 100%22%3E%3Ctext y=%22.9em%22 font-size=%2290%22%3E🧱%3C/text%3E%3C/svg%3E'">
    </div>
    <div class="game-card-info">
        <h2 class="game-card-title">Bricks & Balls</h2>
        <p class="game-card-desc">Aim, fire, and smash numbered bricks. Collect power-ups for extra balls!</p>
    </div>
    <div class="game-card-meta">
        <span class="game-card-cost">1 Credit(s)</span>
        <span class="game-card-spins">Win up to 5 spins!</span>
    </div>
</a>
```

---

## 4. Backend — realm_game_economy table

Insert a config row for the game. Run this SQL against your database,
or add via Super Admin panel if the UI supports it:

```sql
INSERT INTO realm_game_economy (
    realm_id,
    game_id,
    enabled,
    credit_cost,
    spin_rewards
) VALUES (
    'wryon',
    'bricks-balls',
    true,
    1,
    '{
        "tiers": [
            {"threshold": 30, "spins": 5, "label": "30 Rounds — Legendary!"},
            {"threshold": 20, "spins": 3, "label": "20 Rounds — Epic Run!"},
            {"threshold": 12, "spins": 2, "label": "12 Rounds — Strong!"},
            {"threshold": 5,  "spins": 1, "label": "5 Rounds — Getting Started"}
        ]
    }'::jsonb
);
```

The useGameShell hook fetches this via `GET /api/game/config?game=bricks-balls`
and overrides the local defaults automatically.

---

## 5. Deploy Steps

### Dev testing:
1. `cd D:\projects\bricks-balls`
2. `npm install && npm run dev`
3. Game runs standalone at http://localhost:5173/games/bricks-balls/
4. No wallet/credits needed — plays in free mode

### Production deploy:
1. `npm run build`
2. Copy `dist/` contents → `D:\projects\wryon\public\games\bricks-balls\`
3. Apply the 3 frontend patches above (game-shell.js, shared-header.js, games.html)
4. Insert the backend DB row (step 4 above)
5. Commit frontend + push
6. Verify at: https://wryonai.com/games/bricks-balls/index.html

---

## 6. Future: Build Automation (Optional)

If you want to skip the manual copy step, add a PowerShell script:

```powershell
# File: D:\projects\bricks-balls\deploy.ps1
# Builds and copies to wryon/public/games/bricks-balls/

$target = "D:\projects\wryon\public\games\bricks-balls"

Write-Host "Building Bricks & Balls..." -ForegroundColor Cyan
npm run build

if ($LASTEXITCODE -ne 0) {
    Write-Host "Build failed!" -ForegroundColor Red
    exit 1
}

Write-Host "Copying to $target..." -ForegroundColor Cyan
if (Test-Path $target) { Remove-Item -Recurse -Force $target }
Copy-Item -Recurse "dist\*" $target

Write-Host "Done! Files deployed to $target" -ForegroundColor Green
```

This could also be added to the Sync-Claude-Files-BOTH.ps1 workflow
to auto-build game projects during sync.
