import { AnsweredBadge } from "../show/AnswerBoard";
import { useEffect, useRef, useState } from "react";
import { currentQuestion } from "../../shared/movieRound";
import { currentSong } from "../../shared/songRound";
import type { Player } from "../../shared/room";
import { CURTAIN_CLOSE_MS, CURTAIN_OPEN_MS, sceneHoldMs, type ShowState } from "../../shared/scenes";
import { setMusicSection, unlockMusic, type MusicSection } from "../audio/music";
import { isAudioBlocked, isMuted, onAudioChange, playFall, playThump, playWhoosh, setMuted, unlockAudio } from "../audio/sfx";
import { CharacterView } from "../character/CharacterView";
import { useRoom } from "../net/useRoom";
import { Curtains, type CurtainPhase } from "../show/Curtains";
import { IntroStage } from "../show/IntroStage";
import { MovieZoom, QuestionReveal, RoundTitle } from "../show/MovieRound";
import { FinaleQuestion, FinaleReveal, SuitcaseOpen, SuitcaseVote, WinnerStage } from "../show/Finale";
import { LadderReview } from "../show/LadderReview";
import { LiveLadder } from "../show/LiveLadder";
import { RobertRig } from "../show/RobertRig";
import { SongReveal, SongStage } from "../show/SongRound";
import { DiamondStage } from "../ui/DiamondStage";
import { SnowGlobe } from "../ui/SnowGlobe";

const ROOM_KEY = "ccc-room";

function validCode(value: string | null | undefined): string | null {
  const code = (value ?? "").trim().toUpperCase();
  return /^[A-Z0-9]{4,6}$/.test(code) ? code : null;
}

function readStored(kind: "sessionStorage" | "localStorage"): string | null {
  try {
    return validCode(window[kind].getItem(ROOM_KEY));
  } catch {
    return null;
  }
}

/**
 * Keep the TV in the same room across reloads and reconnects: the code lives in the
 * URL (?code=XXXX), sessionStorage, and localStorage. A new code is only made when
 * none of those has one.
 */
function roomCode(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const fromUrl = validCode(new URLSearchParams(window.location.search).get("code"));
  let code = fromUrl ?? readStored("sessionStorage") ?? readStored("localStorage");
  if (!code) {
    code = "";
    for (let i = 0; i < 4; i++) code += alphabet[Math.floor(Math.random() * alphabet.length)]!;
  }
  rememberRoom(code);
  return code;
}

function rememberRoom(code: string) {
  try {
    sessionStorage.setItem(ROOM_KEY, code);
  } catch {
    /* storage blocked */
  }
  try {
    localStorage.setItem(ROOM_KEY, code);
  } catch {
    /* storage blocked */
  }
  const url = new URL(window.location.href);
  if (url.searchParams.get("code") !== code) {
    url.searchParams.set("code", code);
    window.history.replaceState(window.history.state, "", url.toString());
  }
}


function sectionFor(show: ShowState): MusicSection {
  if (show.scene === "winner") return "winner";
  if (show.scene === "lobby" || show.scene === "greeting" || show.scene === "projector" || show.scene === "instructions") {
    return "lobby";
  }
  if (show.scene === "ladder" || show.scene === "vote" || show.scene === "open" || show.round === 2) {
    return "finale";
  }
  if (show.round === 1) return "song";
  return "movie";
}

export function TvLobby() {
  const [code] = useState(roomCode);
  const [origin, setOrigin] = useState(() => window.location.origin);
  // After a reload mid-show, skip the "tap to start" card if this tab already started,
  // so the TV drops straight back into the running game.
  const [started, setStarted] = useState(() => {
    try {
      return sessionStorage.getItem("ccc-started") === code;
    } catch {
      return false;
    }
  });
  const [soundTick, setSoundTick] = useState(0);
  void soundTick;
  const [curtain, setCurtain] = useState<CurtainPhase>("off");
  const { players, entrances, show, play, advancedAt, send } = useRoom(code, "tv");
  const [lockTick, setLockTick] = useState(0);
  void lockTick;
  const hold = sceneHoldMs(show);
  // Measure the hold from when this device received the scene change, not from the
  // server's clock. A phone or TV whose clock runs behind the server would otherwise
  // keep Next disabled long after the hold ended (or forever, if far enough behind).
  const sceneKey = `${advancedAt}|${show.scene}|${show.slide}|${show.round}`;
  const seen = useRef({ key: sceneKey, at: Date.now() });
  if (seen.current.key !== sceneKey) seen.current = { key: sceneKey, at: Date.now() };
  const locked = Date.now() - seen.current.at < hold;
  const lockedRef = useRef(locked);
  lockedRef.current = locked;
  const queuedNext = useRef<{ key: string; at: number } | null>(null);
  const lastSent = useRef<{ key: string; tries: number } | null>(null);
  const [sentTick, setSentTick] = useState(0);
  const sendProceed = () => {
    const prev = lastSent.current;
    lastSent.current = { key: sceneKey, tries: prev && prev.key === sceneKey ? prev.tries + 1 : 1 };
    send({ type: "proceed" });
    setSentTick((n) => n + 1);
  };
  // If the show has not moved 1.5 s after a Next/Skip press (message lost, or the server
  // still held it), press again automatically, up to 3 tries for this scene.
  useEffect(() => {
    const sent = lastSent.current;
    if (!sent || sent.key !== sceneKey || sent.tries >= 3) return;
    const timer = window.setTimeout(() => {
      const current = lastSent.current;
      if (current && current.key === sceneKey && !lockedRef.current) sendProceed();
    }, 1500 + hold);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sceneKey, sentTick]);

  const pressNext = () => {
    if (lockedRef.current) {
      // Tapped during the short transition hold: remember it and send it when the hold ends.
      queuedNext.current = { key: sceneKey, at: Date.now() };
      return;
    }
    sendProceed();
  };

  useEffect(() => {
    if (locked || queuedNext.current === null) return;
    const queued = queuedNext.current;
    queuedNext.current = null;
    // Only honor a tap made shortly before the hold ended (an impatient tap), not an old one.
    if (queued.key === sceneKey) sendProceed();
  }, [locked, sceneKey, send]);

  useEffect(() => {
    if (!locked) return;
    const wait = hold - (Date.now() - seen.current.at);
    const timer = window.setTimeout(() => setLockTick((n) => n + 1), Math.max(wait, 0));
    return () => window.clearTimeout(timer);
    // lockTick must be a dependency: if the timer fires while still locked, this re-runs and
    // schedules the remaining wait. Without it, Next could stay disabled forever.
  }, [locked, hold, advancedAt, lockTick]);
  const [visible, setVisible] = useState<ShowState>(show);
  const holdBack = useRef(false);

  useEffect(() => onAudioChange(() => setSoundTick((n) => n + 1)), []);

  // Per-section Christmas soundtrack
  useEffect(() => {
    setMusicSection(sectionFor(visible));
  }, [visible.scene, visible.round]);

  useEffect(() => {
    const resume = () => {
      if (document.visibilityState === "visible" && started) {
        unlockAudio();
        unlockMusic();
      }
    };
    document.addEventListener("visibilitychange", resume);
    return () => document.removeEventListener("visibilitychange", resume);
  }, [started]);

  useEffect(() => {
    fetch("/api/join")
      .then((res) => res.json())
      .then((data: { origin?: string | null; lan?: string | null }) => {
        const host = window.location.hostname;
        if ((host === "localhost" || host === "127.0.0.1") && data.lan) setOrigin(data.lan);
        else if (data.origin) setOrigin(data.origin);
      })
      .catch(() => undefined);
  }, []);

  const joinUrl = `${origin}/play?room=${code}`;
  const curtainIn = show.scene === "greeting" || show.scene === "round-title";
  const showLiveLadder =
    visible.scene === "round-title" ||
    visible.scene === "question" ||
    visible.scene === "reveal" ||
    visible.scene === "vote" ||
    visible.scene === "open";

  useEffect(() => {
    const live = show.scene === "round-title" || show.scene === "question" || show.scene === "vote" || show.scene === "open";
    if (!live) return;
    const timer = window.setInterval(() => send({ type: "tick" }), 500);
    return () => window.clearInterval(timer);
  }, [show.scene, send]);

  useEffect(() => {
    if (show.scene === "lobby") {
      setCurtain("off");
      setVisible(show);
      return;
    }
    if (!curtainIn) {
      holdBack.current = false;
      setCurtain("open");
      setVisible(show);
      return;
    }
    holdBack.current = true;
    setCurtain("closing");
    playWhoosh();
    const closed = window.setTimeout(() => {
      holdBack.current = false;
      setVisible(show);
      setCurtain("closed");
    }, CURTAIN_CLOSE_MS);
    const opening = window.setTimeout(() => {
      setCurtain("opening");
      playWhoosh();
    }, CURTAIN_CLOSE_MS + 200);
    const opened = window.setTimeout(() => setCurtain("open"), CURTAIN_CLOSE_MS + 200 + CURTAIN_OPEN_MS);
    return () => {
      window.clearTimeout(closed);
      window.clearTimeout(opening);
      window.clearTimeout(opened);
    };
  }, [show.scene, show.round]);

  useEffect(() => {
    if (holdBack.current) return;
    setVisible(show);
  }, [show]);

  return (
    <DiamondStage className="tv">
      <div
        className={`show-root${showLiveLadder ? " has-live-ladder" : ""}${started ? " has-next" : ""}`}
        data-scene={show.scene}
        data-slide={show.slide}
        data-round={show.round}
      >
        <div className="stage-main">
          {visible.scene === "lobby" && (
            <>
              <div className="floor" aria-hidden="true" />
              <div className="tv-sign" data-testid="tv-sign">
                <div className="marquee">
                  <div className="bulbs" aria-hidden="true" />
                  <h1 className="led">
                    <span>Christmas Culture</span>
                    <span>Clatter Ladder</span>
                  </h1>
                </div>
              </div>
              <div className="tv-globe">
                <SnowGlobe joinUrl={joinUrl} code={code} />
              </div>
              <div className="host">
                <RobertRig mouth="X" />
              </div>
              <div className="tv-players">
                {players.length === 0 && <p className="waiting">Waiting for the family</p>}
                {players.map((player) => (
                  <LobbyPlayer key={player.id} player={player} animate={entrances.includes(player.id)} />
                ))}
              </div>
            </>
          )}
          {(visible.scene === "greeting" || visible.scene === "projector" || visible.scene === "instructions") && (
            <IntroStage scene={visible.scene} slide={visible.slide} revealed={curtain === "opening" || curtain === "open"} />
          )}
          {visible.scene === "round-title" && (
            <RoundTitle round={visible.round} revealed={curtain === "opening" || curtain === "open"} />
          )}
          {visible.scene === "question" && visible.round === 0 && currentQuestion(visible) && (
            <MovieZoom question={currentQuestion(visible)!} startedAt={play.questionStartedAt ?? Date.now()} />
          )}
          {visible.scene === "question" && visible.round === 1 && currentSong(visible) && (
            <SongStage song={currentSong(visible)!} startedAt={play.questionStartedAt ?? Date.now()} />
          )}
          {visible.scene === "reveal" && visible.round === 0 && currentQuestion(visible) && (
            <QuestionReveal question={currentQuestion(visible)!} players={players} play={play} />
          )}
          {visible.scene === "reveal" && visible.round === 1 && currentSong(visible) && (
            <SongReveal song={currentSong(visible)!} players={players} play={play} />
          )}
          {visible.scene === "vote" && <SuitcaseVote play={play} />}
          {visible.scene === "open" && <SuitcaseOpen play={play} />}
          {visible.scene === "question" && visible.round === 2 && (
            <FinaleQuestion show={visible} play={play} startedAt={play.questionStartedAt ?? Date.now()} />
          )}
          {visible.scene === "reveal" && visible.round === 2 && <FinaleReveal show={visible} play={play} players={players} />}
          {visible.scene === "winner" && <WinnerStage players={players} play={play} />}
          {visible.scene === "ladder" && <LadderReview players={players} play={play} />}
        </div>

        {showLiveLadder && <LiveLadder players={players} play={play} />}
        {visible.scene === "question" && <AnsweredBadge show={visible} players={players} play={play} />}

        <Curtains phase={curtain} />

        {started && (
          <div className="sound-dock">
            {isAudioBlocked() && (
              <button
                type="button"
                className="sound-enable"
                data-testid="enable-sound"
                onClick={() => {
                  unlockAudio();
                  unlockMusic();
                }}
              >
                Tap to turn on sound
              </button>
            )}
            <button
              type="button"
              className="sound-toggle"
              data-testid="sound-toggle"
              aria-pressed={isMuted()}
              onClick={() => {
                const next = !isMuted();
                setMuted(next);
                if (!next) {
                  unlockAudio();
                  unlockMusic();
                }
              }}
            >
              {isMuted() ? "Sound off" : "Sound on"}
            </button>
          </div>
        )}

        {started && (
          <div className="proceed-dock">
            {show.scene !== "winner" && (
              <button
                type="button"
                className={`proceed tv-next${show.scene === "question" || show.scene === "vote" ? " is-skip" : ""}`}
                data-testid="tv-next"
                aria-disabled={locked}
                onClick={pressNext}
              >
                {show.scene === "question" || show.scene === "vote" ? "Skip" : "Next"}
              </button>
            )}
          </div>
        )}

        {!started && (
          <div className="start-scrim">
            <div className="start-card">
              <h2>Christmas Culture Clatter Ladder</h2>
              <p>Tap once so the TV can play Christmas music and Robert Cane III's voice. On iPhone, turn the silent switch off or turn the volume up.</p>
              <button
                type="button"
                data-testid="start-show"
                autoFocus
                onClick={() => {
                  unlockAudio();
                  unlockMusic();
                  setStarted(true);
                  try {
                    sessionStorage.setItem("ccc-started", code);
                  } catch {
                    /* storage blocked */
                  }
                }}
              >
                Start the show
              </button>
            </div>
          </div>
        )}
      </div>
    </DiamondStage>
  );
}

function LobbyPlayer({ player, animate }: { player: Player; animate: boolean }) {
  const reduce = useState(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches)[0];
  const [phase, setPhase] = useState<"fall" | "wave" | "idle">(animate && !reduce ? "fall" : "idle");
  const [named, setNamed] = useState(!animate || reduce);

  useEffect(() => {
    if (!animate) return;
    if (reduce) {
      playThump();
      return;
    }
    playFall(0.75);
    const thump = window.setTimeout(playThump, 750);
    const wave = window.setTimeout(() => {
      setPhase("wave");
      setNamed(true);
    }, 1450);
    const idle = window.setTimeout(() => setPhase("idle"), 3100);
    return () => {
      window.clearTimeout(thump);
      window.clearTimeout(wave);
      window.clearTimeout(idle);
    };
  }, [animate, reduce]);

  return (
    <div className="spot" data-testid={`player-${player.id}`} data-phase={phase}>
      <div className="ground-shadow" />
      <div className={phase === "fall" ? "actor is-dropping" : "actor"}>
        <CharacterView spec={player.spec} pose={phase === "wave" ? "wave" : "idle"} bob={phase === "idle"} />
      </div>
      {named && <div className="pname show">{player.name}</div>}
    </div>
  );
}
