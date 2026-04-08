// File: bricks-balls/src/ui/GameOverScreen.jsx
// Arcade Layer - Bricks & Balls Game Over Screen
// v1.0.0

export default function GameOverScreen({ stats, spins, label, onPlayAgain }) {
  return (
    <div className="bb-overlay bb-gameover">
      <div className="bb-go-title">Game Over</div>
      <div className="bb-go-score">{stats.score}</div>
      <div className="bb-go-detail">
        Round {stats.round} &nbsp;•&nbsp; {stats.ballCount} ball{stats.ballCount !== 1 ? 's' : ''}
      </div>
      <div className={`bb-go-spins ${spins === 0 ? 'zero' : ''}`}>
        {spins} Spin{spins !== 1 ? 's' : ''} Earned
      </div>
      {label && <div className="bb-go-label">{label}</div>}
      <button className="bb-action-btn" onClick={onPlayAgain}>
        Play Again
      </button>
    </div>
  );
}
