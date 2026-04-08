// File: bricks-balls/src/App.jsx
// Arcade Layer - Bricks & Balls Main Component
// v1.0.0
//
// Architecture:
//   App.jsx      — Phase management (start/playing/gameover), UI overlays
//   GameCanvas   — Canvas ref + game loop (requestAnimationFrame)
//   engine.js    — Pure game logic (no DOM, no React)
//   renderer.js  — Canvas drawing functions
//   useGameShell — Hook for credit/spin integration

import React, { useState, useCallback } from 'react';
import GameCanvas from './game/GameCanvas';
import StartScreen from './ui/StartScreen';
import GameOverScreen from './ui/GameOverScreen';
import HUD from './ui/HUD';
import useGameShell from './hooks/useGameShell';

export default function App() {
  const [phase, setPhase] = useState('start'); // start | playing | gameover
  const [gameStats, setGameStats] = useState({ score: 0, round: 1, ballCount: 1 });
  const [spinResult, setSpinResult] = useState({ spins: 0, label: '' });

  const { requestPlay, completeGame, creditCost, tiers } = useGameShell('bricks-balls');

  // --- Start game (checks credits via GameShell) ---
  const handleStart = useCallback(async () => {
    const result = await requestPlay();
    if (result.success) {
      setPhase('playing');
      setGameStats({ score: 0, round: 1, ballCount: 1 });
    }
    return result;
  }, [requestPlay]);

  // --- Game over (reports score to GameShell for spins) ---
  const handleGameOver = useCallback(async (stats) => {
    setGameStats(stats);
    setPhase('gameover');

    const result = await completeGame({
      score: stats.score,
      round: stats.round,
      balls: stats.ballCount,
    });

    setSpinResult({
      spins: result.spins || 0,
      label: result.label || '',
    });
  }, [completeGame]);

  // --- Stats update during play (for HUD) ---
  const handleStatsUpdate = useCallback((stats) => {
    setGameStats(stats);
  }, []);

  // --- Back to start screen ---
  const handlePlayAgain = useCallback(() => {
    setPhase('start');
  }, []);

  return (
    <div className="bb-shell">
      <div className="bb-game-main">
        <HUD
          round={gameStats.round}
          ballCount={gameStats.ballCount}
          score={gameStats.score}
        />

        <div className="bb-stage">
          <GameCanvas
            phase={phase}
            onGameOver={handleGameOver}
            onStatsUpdate={handleStatsUpdate}
          />

          {phase === 'start' && (
            <StartScreen
              creditCost={creditCost}
              onStart={handleStart}
            />
          )}

          {phase === 'gameover' && (
            <GameOverScreen
              stats={gameStats}
              spins={spinResult.spins}
              label={spinResult.label}
              onPlayAgain={handlePlayAgain}
            />
          )}
        </div>
      </div>
    </div>
  );
}
