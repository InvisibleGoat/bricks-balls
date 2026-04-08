// File: bricks-balls/src/ui/StartScreen.jsx
// Arcade Layer - Bricks & Balls Start Screen
// v1.0.0

import { useState, useCallback } from 'react';

export default function StartScreen({ creditCost, onStart }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleStart = useCallback(async () => {
    setError('');
    setLoading(true);

    try {
      const result = await onStart();
      if (result && !result.success) {
        setError(result.message || 'Could not start game.');
      }
    } catch (err) {
      setError('Something went wrong. Please try again.');
    }

    setLoading(false);
  }, [onStart]);

  return (
    <div className="bb-overlay bb-start">
      <div className="bb-start-title">Bricks &amp; Balls</div>
      <div className="bb-start-sub">
        Aim &amp; fire to smash the bricks.
        <br />
        Collect <span style={{ color: '#2ecc71' }}>+</span> orbs for extra balls!
      </div>
      <div className="bb-cost-info">
        🪙 {creditCost} Credit{creditCost !== 1 ? 's' : ''} to Play
      </div>
      <button
        className="bb-action-btn"
        onClick={handleStart}
        disabled={loading}
      >
        {loading ? '...' : '⚔️ Start Game'}
      </button>
      {error && <div className="bb-error">{error}</div>}
    </div>
  );
}
