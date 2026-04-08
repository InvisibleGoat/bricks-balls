// File: bricks-balls/src/ui/HUD.jsx
// Arcade Layer - Bricks & Balls HUD
// v1.0.0

export default function HUD({ round, ballCount, score }) {
  return (
    <div className="bb-hud">
      <div className="bb-hud-stat">
        <div className="bb-hud-label">Round</div>
        <div className="bb-hud-value">{round}</div>
      </div>
      <div className="bb-hud-stat">
        <div className="bb-hud-label">Balls</div>
        <div className="bb-hud-value">{ballCount}</div>
      </div>
      <div className="bb-hud-stat bb-mobile-credit">
        <span>🪙</span>
        <span className="gs-mobile-token-value">0</span>
      </div>
      <div className="bb-hud-stat">
        <div className="bb-hud-label">Score</div>
        <div className="bb-hud-value gold">{score}</div>
      </div>
    </div>
  );
}
