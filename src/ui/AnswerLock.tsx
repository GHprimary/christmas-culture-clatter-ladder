import { GAME_RULES } from "../../shared/answers";

const RADIUS = 50;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export function AnswerLock({ until, now }: { until: number; now: number }) {
  const left = Math.max(0, until - now);
  const cap = Math.max(1, Math.ceil(GAME_RULES.lockoutMs / 1000));
  const seconds = Math.min(cap, Math.max(1, Math.ceil(left / 1000)));
  const gone = Math.min(1, left / GAME_RULES.lockoutMs);
  return (
    <div className="lockout" data-testid="lockout" data-seconds={seconds} role="status" aria-live="polite">
      <div className="lock-badge">
        <svg className="lock-ring" viewBox="0 0 120 120" aria-hidden="true">
          <circle className="lock-track" cx="60" cy="60" r={RADIUS} />
          <circle
            className="lock-ice"
            cx="60"
            cy="60"
            r={RADIUS}
            strokeDasharray={CIRCUMFERENCE}
            strokeDashoffset={CIRCUMFERENCE * (1 - gone)}
          />
          <g className="lock-flake" strokeLinecap="round" transform="translate(60 40) scale(0.42)">
            <path d="M0 -28 V28 M-24 -14 L24 14 M-24 14 L24 -14" />
            <path d="M0 -16 L-7 -24 M0 -16 L7 -24 M0 16 L-7 24 M0 16 L7 24" />
          </g>
        </svg>
        <p className="lock-count">{seconds}</p>
      </div>
      <p className="lock-caption">Try again in a moment</p>
    </div>
  );
}
