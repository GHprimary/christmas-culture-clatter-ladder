import { attemptSettled } from "../../shared/answers";
import type { PlayState } from "../../shared/movieRound";
import { answerModeFor } from "../../shared/prompt";
import type { Player } from "../../shared/room";
import type { ShowState } from "../../shared/scenes";
import { CharacterView } from "../character/CharacterView";

function seconds(ms: number): string {
  return (Math.max(0, ms) / 1000).toFixed(1) + "s";
}

/** Time from the start of the question until the player's correct tap (or their last tap). */
function answerTime(play: PlayState, id: string, correct: boolean): number | null {
  const attempt = play.byPlayer[id];
  if (!attempt || attempt.guesses.length === 0 || play.questionStartedAt == null) return null;
  const guess = correct
    ? attempt.guesses.find((g) => g.correct) ?? attempt.guesses[attempt.guesses.length - 1]!
    : attempt.guesses[attempt.guesses.length - 1]!;
  return guess.at - play.questionStartedAt;
}

/** Reveal screen: who got it right (fastest first) and who got it wrong, with answer times. */
export function AnswerBoard({ players, play }: { players: Player[]; play: PlayState }) {
  const right = players
    .filter((p) => play.byPlayer[p.id]?.correct)
    .map((p) => ({ player: p, time: answerTime(play, p.id, true) }))
    .sort((a, b) => (a.time ?? Infinity) - (b.time ?? Infinity));
  const wrong = players
    .filter((p) => !play.byPlayer[p.id]?.correct)
    .map((p) => ({ player: p, time: answerTime(play, p.id, false), tried: (play.byPlayer[p.id]?.guesses.length ?? 0) > 0 }));
  const many = players.length > 10;
  const column = (
    kind: "correct" | "wrong",
    rows: { player: Player; time: number | null; tried?: boolean }[],
  ) => (
    <section className={"answer-col is-" + kind} data-testid={"answer-col-" + kind}>
      <h3>
        {kind === "correct" ? "✓ Correct" : "✗ Wrong"} <span>{rows.length}</span>
      </h3>
      <ul className={many ? "is-many" : ""}>
        {rows.length === 0 && <li className="answer-empty">Nobody</li>}
        {rows.map(({ player, time, tried }) => {
          const delta = play.byPlayer[player.id]?.ladderDelta ?? 0;
          return (
            <li key={player.id}>
              <CharacterView spec={player.spec} className="answer-face" />
              <strong>{player.name}</strong>
              {kind === "correct" && (play.byPlayer[player.id]?.points ?? 0) !== 0 && (
                <em>+{play.byPlayer[player.id]?.points}</em>
              )}
              {delta !== 0 && <i className={delta > 0 ? "up" : "down"}>{delta > 0 ? "▲" : "▼"}{Math.abs(delta) > 1 ? Math.abs(delta) : ""}</i>}
              <span className="answer-time">{time == null ? (tried ? "—" : "No answer") : seconds(time)}</span>
            </li>
          );
        })}
      </ul>
    </section>
  );
  return (
    <div className="answer-board" data-testid="answer-board">
      {column("correct", right)}
      {column("wrong", wrong)}
    </div>
  );
}

/** Live "X / Y answered" badge shown on the TV during every question. */
export function AnsweredBadge({ show, players, play }: { show: ShowState; players: Player[]; play: PlayState }) {
  const mode = answerModeFor(show);
  const ids = play.roster.length > 0 ? play.roster : players.map((p) => p.id);
  // Count anyone who has tapped at least once, or who is done with this question.
  const answered = ids.filter((id) => {
    const attempt = play.byPlayer[id];
    return (attempt?.guesses.length ?? 0) > 0 || attemptSettled(attempt, mode);
  }).length;
  const total = Math.max(ids.length, players.length);
  return (
    <div className="answered-badge" data-testid="answered-badge">
      <strong>
        {answered} / {total}
      </strong>{" "}
      answered
    </div>
  );
}
