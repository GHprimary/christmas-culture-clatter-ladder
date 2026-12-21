import { useEffect, useState } from "react";
import type { PlayState } from "../../shared/movieRound";
import type { PromptView } from "../../shared/prompt";
import { AnswerLock } from "../ui/AnswerLock";

export function AnswerPad({
  prompt,
  play,
  playerId,
  onAnswer,
}: {
  prompt: PromptView;
  play: PlayState;
  playerId: string;
  onAnswer: (choice: string) => void;
}) {
  const mine = play.byPlayer[playerId];
  const wrong = new Set(mine?.guesses.filter((guess) => !guess.correct).map((guess) => guess.choice));
  const solved = mine?.correct ?? false;
  const lockedUntil = mine?.lockedUntil ?? null;
  const [tick, setTick] = useState(0);
  const now = Date.now();
  void tick;
  const frozen = lockedUntil != null && now < lockedUntil;

  useEffect(() => {
    if (lockedUntil == null) return;
    const timer = window.setInterval(() => {
      setTick((n) => n + 1);
      if (Date.now() >= lockedUntil) window.clearInterval(timer);
    }, 100);
    return () => window.clearInterval(timer);
  }, [lockedUntil]);

  return (
    <div className="answers" data-testid="answers">
      <p className="eyebrow">{prompt.eyebrow}</p>
      <h1>{solved ? "Locked in" : prompt.headline}</h1>
      {prompt.visual && <p className="phone-emoji">{prompt.visual}</p>}
      <div className="answer-list">
        {prompt.choices.map((title) => {
          const missed = wrong.has(title);
          const correct = solved && title === prompt.correct;
          return (
            <button
              key={title}
              type="button"
              className={missed ? "choice wrong" : correct ? "choice right" : "choice"}
              disabled={missed || solved || frozen || (prompt.oneShot && (mine?.guesses.length ?? 0) > 0)}
              data-testid={`choice-${title}`}
              onClick={() => onAnswer(title)}
            >
              <span>{title}</span>
              {missed && (
                <span className="choice-x" aria-hidden="true">
                  ✕
                </span>
              )}
            </button>
          );
        })}
        {frozen && lockedUntil != null && <AnswerLock until={lockedUntil} now={now} />}
      </div>
      {solved && <p className="status">Watch the TV for the answer.</p>}
    </div>
  );
}
