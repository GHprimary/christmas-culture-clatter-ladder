import { useCallback, useEffect, useState } from "react";
import { playClick } from "../audio/sfx";
import { captionAt } from "../../shared/hostMouth";
import {
  CLICK_MS,
  GLIDE_MS,
  INSTRUCTION_SLIDES,
  REMOTE_MS,
  type SceneId,
} from "../../shared/scenes";
import { EXPLAIN_LINE, INTRO_LINE, HostSpeaker, useOptionalLine } from "./HostSpeaker";
import { useLayoutEffect, useRef } from "react";
import { CandyCaneArrow, useRulesReader } from "./RulesReader";

export function IntroStage({
  scene,
  slide,
  revealed,
}: {
  scene: SceneId;
  slide: number;
  /** Curtains have opened, so the lectern is allowed to show. */
  revealed: boolean;
}) {
  const [beat, setBeat] = useState<"hold" | "glide" | "remote" | "click" | "screen">("hold");
  const [spokenAt, setSpokenAt] = useState(0);
  const explain = useOptionalLine("explain", EXPLAIN_LINE);
  const onTime = useCallback((time: number) => setSpokenAt(time), []);

  useEffect(() => {
    if (scene === "instructions") {
      setBeat("screen");
      return;
    }
    if (scene !== "projector") {
      setBeat("hold");
      return;
    }
    setBeat("glide");
    const remote = window.setTimeout(() => setBeat("remote"), GLIDE_MS);
    const click = window.setTimeout(() => {
      setBeat("click");
      playClick();
    }, GLIDE_MS + REMOTE_MS);
    const screen = window.setTimeout(() => setBeat("screen"), GLIDE_MS + REMOTE_MS + CLICK_MS);
    return () => {
      window.clearTimeout(remote);
      window.clearTimeout(click);
      window.clearTimeout(screen);
    };
  }, [scene]);

  const atLeft = scene === "instructions" || beat !== "hold";
  const remote = beat === "remote" ? "up" : beat === "click" || beat === "screen" ? "click" : "hidden";
  const screenOn = beat === "screen";
  const lecternOn = scene === "greeting" || (scene === "projector" && !screenOn);
  const slideIndex = scene === "instructions" ? slide : 0;
  const blocks = INSTRUCTION_SLIDES[slideIndex] ?? INSTRUCTION_SLIDES[0];
  const lecternLine = scene === "greeting" && slide < 1 ? INTRO_LINE : explain;
  const talking = scene === "greeting" && revealed;
  const caption = captionAt(lecternLine.phrases, lecternLine.caption ?? "", spokenAt);

  // Robert reads the rules on the projector aloud, one point at a time, once the screen is on.
  const rulesOn = (scene === "projector" || scene === "instructions") && screenOn;
  const reader = useRulesReader(rulesOn, slideIndex);
  const slideRef = useRef<HTMLDivElement>(null);
  const [arrowTop, setArrowTop] = useState<number | null>(null);
  useLayoutEffect(() => {
    const slideEl = slideRef.current;
    if (!rulesOn || !slideEl || reader.point < 0) {
      setArrowTop(null);
      return;
    }
    const measure = () => {
      const target = slideEl.querySelector<HTMLElement>(`[data-rule-point="${reader.point}"]`);
      if (!target) return;
      const a = slideEl.getBoundingClientRect();
      const b = target.getBoundingClientRect();
      const scale = a.height / (slideEl.offsetHeight || 1) || 1;
      setArrowTop((b.top - a.top + b.height / 2) / scale);
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [rulesOn, reader.point, slideIndex, scene]);

  return (
    <div className="intro-stage" data-testid="intro-stage" data-scene={scene}>
      <div className="stage-floor" aria-hidden="true" />
      <HostSpeaker line={lecternLine} atLeft={atLeft} remote={remote} talking={talking} onTime={onTime} mouthOverride={rulesOn ? reader.mouth : undefined} />
      {lecternOn && (
        <div className="lectern" data-testid="lectern">
          <div className="led-strip top" />
          <div className="led-strip side left" />
          <div className="led-strip side right" />
          <div className="lectern-top" />
          <div className="lectern-body" />
        </div>
      )}
      {(scene === "projector" || scene === "instructions") && (
        <>
          <div className={screenOn ? "beam on" : "beam"} aria-hidden="true" />
          <div className={screenOn ? "projector on" : "projector"} data-testid="projector">
            <div className="slide" key={`${scene}-${slideIndex}`} ref={slideRef}>
              {blocks.map((block, index) => {
                const active = rulesOn && reader.point === index;
                const cls = active ? "rule-point is-reading" : "rule-point";
                return block.kind === "line" ? (
                  <p key={index} className={cls} data-rule-point={index}>
                    {block.text}
                  </p>
                ) : (
                  <div key={index} className={`steps ${cls}`} data-rule-point={index}>
                    {block.steps.map((step) => (
                      <span key={step}>{step}</span>
                    ))}
                  </div>
                );
              })}
              {arrowTop !== null && (
                <div className="candy-arrow-wrap" style={{ top: arrowTop }} data-point={reader.point}>
                  <CandyCaneArrow />
                </div>
              )}
            </div>
          </div>
        </>
      )}
      {talking && caption && (
        <p className="caption" data-testid="caption">
          {caption}
        </p>
      )}
    </div>
  );
}
