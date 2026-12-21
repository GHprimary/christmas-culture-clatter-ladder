import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { sceneHoldMs, sceneLabel } from "../../shared/scenes";
import { useRoom } from "../net/useRoom";
import { DiamondStage } from "../ui/DiamondStage";

export function HostRemote() {
  const [params, setParams] = useSearchParams();
  const fromUrl = (params.get("room") ?? "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6);
  const [typed, setTyped] = useState(fromUrl);
  const code = fromUrl;
  const { show, players, advancedAt, status, send } = useRoom(code || null, "player");
  const [lockTick, setLockTick] = useState(0);
  void lockTick;
  const hold = sceneHoldMs(show);
  const locked = Date.now() - advancedAt < hold;

  useEffect(() => {
    if (!locked) return;
    const wait = hold - (Date.now() - advancedAt);
    const timer = window.setTimeout(() => setLockTick((n) => n + 1), Math.max(wait, 0));
    return () => window.clearTimeout(timer);
  }, [locked, hold, advancedAt]);

  return (
    <DiamondStage className="phone host-remote">
      <div className="name-step">
        <p className="eyebrow">Host Controller</p>
        <h1>{code ? `Room ${code}` : "Host Remote"}</h1>
        <p>{code ? `${sceneLabel(show)} · ${players.length} ${players.length === 1 ? "player" : "players"}` : "Type the room code from the TV."}</p>
        {!code && (
          <form
            onSubmit={(event) => {
              event.preventDefault();
              const clean = typed.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6);
              if (clean) setParams({ room: clean }, { replace: true });
            }}
          >
            <label>
              Room code
              <input
                value={typed}
                onChange={(event) => setTyped(event.target.value.toUpperCase())}
                maxLength={6}
                autoCapitalize="characters"
                placeholder="CODE"
              />
            </label>
            <button className="done" type="submit">
              Open
            </button>
          </form>
        )}
        {code && (
          <>
            <p className="status">{status === "open" ? `Connected to room ${code}` : "Connecting…"}</p>
            {show.scene !== "winner" ? (
              <button
                type="button"
                className="done host-proceed"
                data-testid="host-proceed"
                disabled={locked}
                onClick={() => send({ type: "proceed" })}
              >
                {show.scene === "question" ? "Skip" : "Proceed"}
              </button>
            ) : (
              <p className="status">Show complete!</p>
            )}
          </>
        )}
      </div>
    </DiamondStage>
  );
}
