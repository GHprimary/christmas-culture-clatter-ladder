import { AnswerBoard } from "./AnswerBoard";
import { useEffect, useState } from "react";
import { FINALE, finaleCategoryName, finaleCorrect, finaleQuestion, voteCounts } from "../../shared/finaleRound";
import type { PlayState } from "../../shared/movieRound";
import type { Player } from "../../shared/room";
import type { ShowState } from "../../shared/scenes";
import { CharacterView } from "../character/CharacterView";
import { HostSpeaker, WINNER_LINE, useOptionalLine } from "./HostSpeaker";

export function SuitcaseVote({ play }: { play: PlayState }) {
  return <SuitcaseRow counts={voteCounts(play.votes)} openIndex={null} />;
}

export function SuitcaseOpen({ play }: { play: PlayState }) {
  return <SuitcaseRow counts={voteCounts(play.votes)} openIndex={play.category} />;
}

function SuitcaseRow({ counts, openIndex }: { counts: number[]; openIndex: number | null }) {
  const total = counts.reduce((sum, count) => sum + count, 0);
  return (
    <div className="suitcases" data-testid="suitcases" data-open={openIndex ?? ""}>
      {FINALE.categories.map((category, index) => {
        const votes = counts[index] ?? 0;
        const width = total === 0 ? 0 : (votes / total) * 100;
        const open = openIndex === index;
        return (
          <article key={category.id} className={open ? "suitcase is-open is-lit" : "suitcase"} data-testid={`suitcase-${index}`}>
            <div className="case">
              <div className="lid">
                <span className="handle" />
              </div>
              <div className="body">
                <strong>{category.name}</strong>
              </div>
            </div>
            <div className="meter" aria-label={`${votes} votes`}>
              <span style={{ width: `${width}%` }} />
              <em>{votes}</em>
            </div>
          </article>
        );
      })}
    </div>
  );
}

export function FinaleQuestion({ show, play, startedAt }: { show: ShowState; play: PlayState; startedAt: number }) {
  const question = finaleQuestion(play.category ?? 0, show.slide);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 200);
    return () => window.clearInterval(timer);
  }, []);
  if (!question) return null;
  const left = Math.max(0, 1 - Math.max(0, now - startedAt) / FINALE.questionMs);
  const emoji = Boolean(question.prompt);
  return (
    <div className={emoji ? "finale-q emoji" : "finale-q"} data-testid="finale-question">
      <p className="led-kicker">{emoji ? question.prompt : finaleCategoryName(play.category)}</p>
      <h1>{question.text}</h1>
      <div className="decay" aria-hidden="true">
        <span style={{ transform: `scaleX(${left})` }} />
      </div>
    </div>
  );
}

export function FinaleReveal({ show, play, players }: { show: ShowState; play: PlayState; players: Player[] }) {
  const question = finaleQuestion(play.category ?? 0, show.slide);
  if (!question) return null;
  return (
    <div className="finale-reveal" data-testid="reveal">
      <p className="reveal-kicker">{finaleCategoryName(play.category)}</p>
      {question.prompt && <p className="emoji-reveal">{question.text}</p>}
      <h2>{finaleCorrect(question)}</h2>
      <AnswerBoard players={players} play={play} />
    </div>
  );
}

export function WinnerStage({ players, play }: { players: Player[]; play: PlayState }) {
  const ranked = [...players].sort(
    (a, b) => (play.standings[b.id]?.score ?? 0) - (play.standings[a.id]?.score ?? 0) || a.joinedAt - b.joinedAt,
  );
  const closing = useOptionalLine("winner", WINNER_LINE);
  const seats = [ranked[1], ranked[0], ranked[2]];
  const ranks = [2, 1, 3];
  const cols = ranked.length > 12 ? 3 : ranked.length > 6 ? 2 : 1;
  return (
    <div className="winner-stage" data-testid="winner">
      <div className="confetti" aria-hidden="true">
        {Array.from({ length: 28 }, (_, index) => (
          <i
            key={index}
            style={{
              left: `${(index * 37) % 100}%`,
              top: `${(index % 6) * 14}%`,
              animationDelay: `${(index % 8) * 0.28}s`,
              background: ["#f0c14a", "#e23b3b", "#7ec8ff", "#8dffb0"][index % 4],
            }}
          />
        ))}
      </div>
      <p className="robert-line" data-testid="robert-line">
        {closing.caption}
      </p>
      <div className="winner-board" data-testid="winner-board">
        <div className="podium" data-testid="podium">
          {seats.map((player, index) =>
            player ? (
              <div key={player.id} className={`place rank-${ranks[index]}`}>
                <CharacterView spec={player.spec} className="podium-face" />
                <strong>{player.name}</strong>
                <span>{play.standings[player.id]?.score ?? 0}</span>
                <b>{ranks[index] === 1 ? "1st" : ranks[index] === 2 ? "2nd" : "3rd"}</b>
              </div>
            ) : (
              <div key={index} className="place empty" />
            ),
          )}
        </div>
        <div
          className={`standings-box${ranked.length > 12 ? " many" : ""}`}
          data-testid="standings-box"
          style={{ ["--cols" as string]: cols,
            ["--rows" as string]: Math.ceil(ranked.length / cols),
          }}
        >
          <p className="standings-title">Final standings</p>
          <ol className="standings-list">
            {ranked.map((player, index) => (
              <li key={player.id} className={index < 3 ? `top top-${index + 1}` : ""} data-testid={`standing-${player.id}`}>
                <b className="standings-rank">{index + 1}</b>
                <CharacterView spec={player.spec} className="standings-face" />
                <strong>{player.name}</strong>
                <span>{(play.standings[player.id]?.score ?? 0).toLocaleString("en-US")} pts</span>
              </li>
            ))}
          </ol>
        </div>
      </div>
      <HostSpeaker line={closing} atLeft talking remote="hidden" />
    </div>
  );
}
