import { GAME_RULES } from "../../shared/answers";
import type { PlayState } from "../../shared/movieRound";
import type { Player } from "../../shared/room";
import { CharacterView } from "../character/CharacterView";
import { HostSpeaker, useOptionalLine, type HostLine } from "./HostSpeaker";

const LADDER_LOOK: HostLine = { caption: "It's time for our ladder check-in! Look at that Christmas ladder! Everyone's climbing up, and we are shaking up!" };
const LADDER_PRETTY: HostLine = { caption: "Would you look at how high those climbers have gotten! Their eyes are on the star! This is great!" };

function rungOf(play: PlayState, id: string): number {
  return Math.max(0, Math.min(GAME_RULES.ladder.length - 1, play.standings[id]?.ladder ?? 0));
}

function pointsOf(play: PlayState, id: string): number {
  return play.standings[id]?.score ?? 0;
}

export function LadderReview({ players, play }: { players: Player[]; play: PlayState }) {
  const look = useOptionalLine("ladder-look", LADDER_LOOK);
  const pretty = useOptionalLine("ladder-pretty", LADDER_PRETTY);
  const topRung = players.reduce((best, player) => Math.max(best, play.standings[player.id]?.ladder ?? 0), 0);
  const spoken = topRung >= 3 ? pretty : look;
  const top = [...players]
    .sort((a, b) => pointsOf(play, b.id) - pointsOf(play, a.id) || a.joinedAt - b.joinedAt)
    .slice(0, 5);

  return (
    <div className="ladder-review" data-testid="ladder-review">
      <div className="tree uniform-ladder" data-testid="ladder-tree">
        <div className="tree-star" aria-hidden="true">★</div>
        <div className="uniform-ladder-frame">
          <div className="ladder-rail left" aria-hidden="true" />
          <div className="ladder-rail right" aria-hidden="true" />
          {[...GAME_RULES.ladder].map((_, fromTop) => {
            const rung = GAME_RULES.ladder.length - 1 - fromTop;
            const here = players.filter((player) => rungOf(play, player.id) === rung);
            return (
              <div key={rung} className="rung uniform-rung" data-rung={rung}>
                <span>{GAME_RULES.ladder[rung]}×</span>
                <div className="rung-people">
                  {here.map((player) => (
                    <div key={player.id} data-testid={`rung-player-${player.id}`}>
                      <CharacterView spec={player.spec} className="rung-face" />
                      <em>{player.name}</em>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>
      <div className="ladder-side">
        <p className="ladder-line" data-testid="ladder-line">
          {spoken.caption}
        </p>
        <ul className="top-scores">
          {top.map((player) => (
            <li key={player.id}>
              <strong>{player.name}</strong>
              <span>{pointsOf(play, player.id).toLocaleString("en-US")}</span>
            </li>
          ))}
        </ul>
      </div>
      <HostSpeaker line={spoken} atLeft={false} remote="hidden" talking />
    </div>
  );
}
