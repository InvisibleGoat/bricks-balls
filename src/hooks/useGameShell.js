// File: bricks-balls/src/hooks/useGameShell.js
// Arcade Layer - GameShell Integration Hook
// v1.0.0
//
// Bridges the React game with the platform's token economy:
//   - Loads game config (credit cost, spin reward tiers) from API
//   - Handles requestPlay (deduct credits, get session token)
//   - Handles completeGame (report score, receive spins)
//
// Gracefully degrades when window.GameShell is unavailable (dev mode).
// In that case, games run in "free mode" with no credit cost.

import { useState, useEffect, useRef, useCallback } from 'react';

// Default spin reward tiers (overridden by API config)
const DEFAULT_TIERS = [
  { round: 30, spins: 5, label: '30 Rounds — 5 spins!' },
  { round: 20, spins: 3, label: '20 Rounds — 3 spins!' },
  { round: 12, spins: 2, label: '12 Rounds — 2 spins!' },
  { round: 5,  spins: 1, label: '5 Rounds — 1 spin!' },
  { round: 0,  spins: 0, label: 'No spins earned' },
];

export default function useGameShell(gameId) {
  const [creditCost, setCreditCost] = useState(1);
  const [tiers, setTiers] = useState(DEFAULT_TIERS);
  const sessionTokenRef = useRef(null);

  // --- Load config from API on mount ---
  useEffect(() => {
    if (!window.GameShell) {
      console.log(`[${gameId}] GameShell not available — free mode`);
      return;
    }

    window.GameShell.fetchGameConfig(gameId)
      .then((config) => {
        if (!config) return;

        // Credit cost
        const cost = config.credit_cost ?? config.token_cost;
        if (cost !== undefined) {
          setCreditCost(cost);
        }

        // Spin reward tiers
        if (config.spin_rewards && config.spin_rewards.tiers) {
          const apiTiers = config.spin_rewards.tiers
            .map((t) => ({
              round: t.threshold,
              spins: t.spins,
              label: t.label || `${t.spins} spin${t.spins !== 1 ? 's' : ''} earned!`,
            }))
            .sort((a, b) => b.round - a.round);
          setTiers(apiTiers);
        }
      })
      .catch(() => {
        console.log(`[${gameId}] Config load failed, using defaults`);
      });
  }, [gameId]);

  // --- Request play (deduct credits) ---
  const requestPlay = useCallback(async () => {
    // No GameShell → free mode
    if (!window.GameShell) {
      sessionTokenRef.current = null;
      return { success: true };
    }

    // Free game (0 cost) → skip economy
    if (creditCost === 0) {
      sessionTokenRef.current = null;
      return { success: true };
    }

    try {
      const result = await window.GameShell.startGame(gameId);

      if (result.success) {
        sessionTokenRef.current = result.sessionToken;
        return { success: true };
      }

      // Handle insufficient tokens — open purchase modal
      if (result.error === 'insufficient_tokens') {
        if (window.GameShell.showTokenPurchaseModal) {
          return new Promise((resolve) => {
            window.GameShell.showTokenPurchaseModal({
              requiredTokens: result.requiredTokens || creditCost,
              currentTokens: result.currentTokens || 0,
              onPurchase: () => {
                // Retry after purchase
                requestPlay().then(resolve);
              },
            });
            // Don't resolve yet — wait for purchase callback or user dismissal
            // If user dismisses, modal handles it. We resolve with failure.
            // TODO: Add onDismiss callback when GameShell supports it
          });
        }
      }

      return {
        success: false,
        error: result.error,
        message: result.message || getErrorMessage(result.error, result),
      };
    } catch (err) {
      return {
        success: false,
        error: 'network_error',
        message: '⚠️ Server connection failed. Please try again.',
      };
    }
  }, [gameId, creditCost]);

  // --- Complete game (report score, receive spins) ---
  const completeGame = useCallback(async (stats) => {
    // Calculate local spins from tiers
    let localSpins = 0;
    let localLabel = '';
    for (const tier of tiers) {
      if (stats.round >= tier.round) {
        localSpins = tier.spins;
        localLabel = tier.label;
        break;
      }
    }

    // No GameShell → return local calculation
    if (!window.GameShell) {
      return { spins: localSpins, label: localLabel };
    }

    // Server validation (if we have a session token)
    if (sessionTokenRef.current) {
      try {
        const result = await window.GameShell.completeGame({
          game: gameId,
          score: stats.score,
          round: stats.round,
          balls: stats.balls || stats.ballCount,
          sessionToken: sessionTokenRef.current,
        });

        sessionTokenRef.current = null;

        if (result && result.success) {
          return {
            spins: result.spinsAwarded || 0,
            label: result.rewardTier || localLabel,
          };
        }
      } catch (err) {
        console.warn(`[${gameId}] completeGame failed:`, err);
      }
      sessionTokenRef.current = null;
    } else if (localSpins > 0) {
      // Legacy fallback: no session token, award locally
      await window.GameShell.awardSpins(localSpins, gameId);
    }

    return { spins: localSpins, label: localLabel };
  }, [gameId, tiers]);

  return {
    creditCost,
    tiers,
    requestPlay,
    completeGame,
  };
}

// --- Error message helper ---
function getErrorMessage(error, result) {
  switch (error) {
    case 'wallet_required':
      return '🔗 Connect your wallet to play!';
    case 'insufficient_tokens':
      return `🪙 Not enough credits. You need ${result.requiredTokens || 1}.`;
    case 'network_error':
      return '⚠️ Server connection failed. Please try again.';
    default:
      return '❌ Could not start game.';
  }
}
