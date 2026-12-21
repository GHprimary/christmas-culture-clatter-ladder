import { GAME_RULES } from "../../shared/answers";
import type { PlayState } from "../../shared/movieRound";
import type { Player } from "../../shared/room";
import { CharacterView } from "../character/CharacterView";

function rungOf(play: PlayState, id: string): number {
  return Math.max(0, Math.min(GAME_RULES.ladder.length - 1, play.standings[id]?.ladder ?? 0));
}

function pointsOf(play: PlayState, id: string): number {
  return play.standings[id]?.score ?? 0;
}

export function LiveLadder({ players, play }: { players: Player[]; play: PlayState }) {
  const ranked = [...players].sort(
    (a, b) => pointsOf(play, b.id) - pointsOf(play, a.id) || a.joinedAt - b.joinedAt,
  );
  const leaderId = ranked[0] && pointsOf(play, ranked[0].id) > 0 ? ranked[0].id : null;

  return (
    <aside className="live-ladder" data-testid="live-ladder" aria-label="Live Christmas Ladder">
      <div className="live-ladder-header">
        <span className="live-ladder-star" aria-hidden="true">★</span>
        <span>LIVE LADDER</span>
      </div>
      <div className="live-ladder-frame">
        <div className="ladder-rail left" aria-hidden="true" />
        <div className="ladder-rail right" aria-hidden="true" />
        <div className="live-ladder-rungs">
          {[...GAME_RULES.ladder].map((_, fromTop) => {
            const rung = GAME_RULES.ladder.length - 1 - fromTop;
            const here = ranked.filter((player) => rungOf(play, player.id) === rung);
            return (
              <div key={rung} className="live-rung" data-testid={`live-rung-${rung}`} data-rung={rung}>
                <span className="live-rung-mult">{GAME_RULES.ladder[rung]}×</span>
                <div className="live-rung-players">
                  {here.map((player) => {
                    const pts = pointsOf(play, player.id);
                    const isLeader = player.id === leaderId;
                    return (
                      <div
                        key={player.id}
                        className={isLeader ? "live-chip is-leader" : "live-chip"}
                        data-testid={`live-player-${player.id}`}
                      >
                        <CharacterView spec={player.spec} className="live-chip-face" />
                        <div className="live-chip-meta">
                          <strong>{player.name}</strong>
                          <span>{pts.toLocaleString("en-US")}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </aside>
  );
}
