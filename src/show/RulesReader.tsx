import { useEffect, useState } from "react";
import { mouthAt, type MouthCue, type MouthShape } from "../../shared/hostMouth";
import { isAudioBlocked, onAudioChange, playVoiceUrl, type VoiceHandle } from "../audio/sfx";

/** One clip per bullet point on each rules page, so the arrow timing is exact. */
export const RULES_CLIPS: string[][] = [
  ["rules-0-0", "rules-0-1", "rules-0-2"],
  ["rules-1-0", "rules-1-1", "rules-1-2"],
];

const GAP_MS = 380;

/**
 * Robert reads the projector's rules one point at a time.
 * Returns the point he is reading (-1 before he starts) and his mouth shape.
 * If sound is muted or blocked, the arrow still walks down the points on a timer.
 */
export function useRulesReader(active: boolean, slide: number): { point: number; mouth: MouthShape } {
  const [point, setPoint] = useState(-1);
  const [mouth, setMouth] = useState<MouthShape>("X");

  useEffect(() => {
    setPoint(-1);
    setMouth("X");
    if (!active) return;
    const clips = RULES_CLIPS[slide] ?? RULES_CLIPS[0];
    let cancelled = false;
    let handle: VoiceHandle | null = null;
    let frame = 0;
    let timer = 0;
    let cues: (MouthCue[] | undefined)[] = clips.map(() => undefined);
    let durations: number[] = clips.map(() => 2.2);

    const load = Promise.all(
      clips.map(async (id, i) => {
        try {
          const res = await fetch(`/host/lines/${id}.json`);
          if (!res.ok) return;
          const doc = (await res.json()) as { mouthCues?: MouthCue[]; metadata?: { duration?: number } };
          cues[i] = doc.mouthCues;
          if (doc.metadata?.duration) durations[i] = doc.metadata.duration;
        } catch {
          /* keep defaults */
        }
      }),
    );

    const finishPoint = (i: number) => {
      if (cancelled) return;
      setMouth("X");
      timer = window.setTimeout(() => playPoint(i + 1), GAP_MS);
    };

    const timedPoint = (i: number) => {
      // No sound available: keep the arrow moving in step with how long the line would take.
      const started = performance.now();
      const tick = () => {
        if (cancelled) return;
        if ((performance.now() - started) / 1000 >= durations[i]) finishPoint(i);
        else frame = window.requestAnimationFrame(tick);
      };
      frame = window.requestAnimationFrame(tick);
    };

    const playPoint = (i: number) => {
      if (cancelled || i >= clips.length) return;
      setPoint(i);
      void playVoiceUrl(`/host/lines/${clips[i]}.mp3`).then((next) => {
        if (cancelled) {
          next?.stop();
          return;
        }
        if (!next) {
          timedPoint(i);
          return;
        }
        handle = next;
        const tick = () => {
          if (cancelled || !handle) return;
          const now = handle.time();
          const shape = mouthAt(cues[i], now);
          setMouth((prev) => (prev === shape ? prev : shape));
          if (now < handle.duration - 0.02) frame = window.requestAnimationFrame(tick);
          else {
            handle = null;
            finishPoint(i);
          }
        };
        frame = window.requestAnimationFrame(tick);
      });
    };

    void load.then(() => {
      if (cancelled) return;
      timer = window.setTimeout(() => playPoint(0), 250);
    });

    // If the TV's sound gets unlocked mid-way we simply carry on; nothing to restart.
    const stopWatch = onAudioChange(() => undefined);
    void isAudioBlocked;

    return () => {
      cancelled = true;
      stopWatch();
      window.cancelAnimationFrame(frame);
      window.clearTimeout(timer);
      handle?.stop();
    };
  }, [active, slide]);

  return { point, mouth };
}

/** Red-and-white striped candy cane arrow that points at the rule Robert is reading. */
export function CandyCaneArrow() {
  return (
    <svg className="candy-arrow" viewBox="0 0 120 70" aria-hidden="true" data-testid="candy-arrow">
      <defs>
        <pattern id="candy-stripes" width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(35)">
          <rect width="14" height="14" fill="#fffdf8" />
          <rect width="7" height="14" fill="#e0242f" />
        </pattern>
        <clipPath id="candy-arrow-shape">
          <path d="M6 24 H70 V8 L116 35 L70 62 V46 H6 Q2 46 2 42 V28 Q2 24 6 24 Z" />
        </clipPath>
      </defs>
      <g clipPath="url(#candy-arrow-shape)">
        <rect x="0" y="0" width="120" height="70" fill="url(#candy-stripes)" />
      </g>
      <path
        d="M6 24 H70 V8 L116 35 L70 62 V46 H6 Q2 46 2 42 V28 Q2 24 6 24 Z"
        fill="none"
        stroke="#7a0f16"
        strokeWidth="4"
        strokeLinejoin="round"
      />
    </svg>
  );
}
