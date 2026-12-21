import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { DEFAULT_SPEC, type CharacterSpec } from "../../shared/catalog";
import { currentPrompt } from "../../shared/prompt";
import { sanitizeSpec } from "../../shared/room";
import { CharacterView } from "../character/CharacterView";
import { useRoom } from "../net/useRoom";
import { DiamondStage } from "../ui/DiamondStage";
import { AnswerPad } from "./AnswerPad";
import { VotePad } from "./VotePad";
import { CharacterCreator } from "./CharacterCreator";

function playerId(): string {
  const key = "ccc-player-id";
  const existing = sessionStorage.getItem(key);
  if (existing) return existing;
  const id = crypto.randomUUID();
  sessionStorage.setItem(key, id);
  return id;
}

function loadSpec(): CharacterSpec {
  try {
    const parsed = sanitizeSpec(JSON.parse(sessionStorage.getItem("ccc-spec") ?? ""));
    return parsed ?? { ...DEFAULT_SPEC };
  } catch {
    return { ...DEFAULT_SPEC };
  }
}

export function PlayPhone() {
  const [params, setParams] = useSearchParams();
  const roomFromUrl = (params.get("room") ?? "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6);
  const [code, setCode] = useState(roomFromUrl);
  const [name, setName] = useState(() => sessionStorage.getItem("ccc-name") ?? "");
  const [spec, setSpec] = useState<CharacterSpec>(loadSpec);
  const [step, setStep] = useState<"name" | "create" | "ready">(() =>
    sessionStorage.getItem("ccc-ready") === "1" && sessionStorage.getItem("ccc-name") ? "ready" : "name",
  );
  const id = useMemo(playerId, []);
  const { status, error, send, show, play } = useRoom(code || null, "player");
  const prompt = currentPrompt(show, play);

  useEffect(() => {
    sessionStorage.setItem("ccc-spec", JSON.stringify(spec));
  }, [spec]);

  useEffect(() => {
    if (step !== "ready" || !code || status !== "open") return;
    send({
      type: "join",
      player: { id, name: name.trim(), spec, joinedAt: Date.now() },
    });
  }, [step, code, status, id, name, spec, send]);

  function saveCode(next: string) {
    const clean = next.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6);
    setCode(clean);
    if (clean) setParams({ room: clean }, { replace: true });
  }

  function finish() {
    const trimmed = name.trim();
    if (!trimmed) {
      setStep("name");
      return;
    }
    sessionStorage.setItem("ccc-name", trimmed);
    sessionStorage.setItem("ccc-ready", "1");
    setName(trimmed);
    setStep("ready");
  }

  return (
    <DiamondStage className="phone">
      {step === "name" && (
        <form
          className="name-step"
          onSubmit={(event) => {
            event.preventDefault();
            if (!name.trim()) return;
            sessionStorage.setItem("ccc-name", name.trim());
            setName(name.trim());
            setStep("create");
          }}
        >
          <h1>What's your name?</h1>
          <label>
            Your name
            <input
              value={name}
              onChange={(event) => setName(event.target.value.slice(0, 16))}
              maxLength={16}
              autoFocus
              autoComplete="nickname"
              placeholder="Name"
            />
          </label>
          <label>
            Room code on the TV
            <input
              value={code}
              onChange={(event) => saveCode(event.target.value)}
              maxLength={6}
              autoCapitalize="characters"
              autoCorrect="off"
              placeholder="CODE"
            />
          </label>
          <button className="done" type="submit" disabled={!name.trim()}>
            Next
          </button>
        </form>
      )}
      {step === "create" && <CharacterCreator spec={spec} onChange={setSpec} onDone={finish} />}
      {step === "ready" && show.scene === "vote" && (
        <div className="ready">
          <VotePad
            picked={play.votes[id] ?? null}
            onVote={(category) => send({ type: "vote", playerId: id, category })}
          />
        </div>
      )}
      {step === "ready" && (show.scene === "open" || show.scene === "winner" || show.scene === "ladder") && (
        <div className="ready">
          <h1>{show.scene === "winner" ? "The winner!" : "Watch the TV"}</h1>
          <p>Look at the big screen.</p>
        </div>
      )}
      {step === "ready" && show.scene === "question" && prompt && (
        <div className="ready">
          <AnswerPad
            prompt={prompt}
            play={play}
            playerId={id}
            onAnswer={(choice) => send({ type: "answer", playerId: id, choice })}
          />
        </div>
      )}
      {step === "ready" && show.scene === "reveal" && prompt && (
        <div className="ready">
          <h1>{prompt.correct}</h1>
          <p>Look at the TV.</p>
        </div>
      )}
      {step === "ready" &&
        show.scene !== "question" &&
        show.scene !== "reveal" &&
        show.scene !== "vote" &&
        show.scene !== "open" &&
        show.scene !== "winner" &&
        show.scene !== "ladder" && (
        <div className="ready">
          <CharacterView spec={spec} bob />
          <h1>You're in, {name}!</h1>
          <p>{code ? `Look for yourself on the TV. Room ${code}.` : "Enter the room code from the TV."}</p>
          {!code && (
            <label>
              Room code
              <input
                value={code}
                onChange={(event) => saveCode(event.target.value)}
                maxLength={6}
                autoCapitalize="characters"
                placeholder="CODE"
              />
            </label>
          )}
          {error && <p className="warn">{error}</p>}
          <p className="status">{status === "open" ? "Connected to the TV" : "Connecting to the TV…"}</p>
          <button
            type="button"
            className="done ghost"
            onClick={() => {
              sessionStorage.removeItem("ccc-ready");
              setStep("create");
            }}
          >
            Change character
          </button>
        </div>
      )}
    </DiamondStage>
  );
}
