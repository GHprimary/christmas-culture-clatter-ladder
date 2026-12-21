import { useEffect, useState } from "react";
import introFile from "./robert-intro.cues.json";
import {
  mouthAt,
  type CaptionPhrase,
  type MouthCue,
  type MouthShape,
} from "../../shared/hostMouth";
import { RobertRig } from "./RobertRig";
import { isAudioBlocked, onAudioChange, playVoiceUrl, type VoiceHandle } from "../audio/sfx";

export type { MouthShape, MouthCue };

export interface HostLine {
  /** Speech MP3. Omit until the line has been rendered. */
  audioUrl?: string;
  /** Rhubarb mouthCues. Times are seconds on audioUrl. */
  mouthCues?: MouthCue[];
  caption?: string;
  /** On-screen lines stepped by the same audio clock as the mouth. */
  phrases?: CaptionPhrase[];
}

const introCues = introFile.mouthCues as MouthCue[];

/** The welcome that plays when the curtains open. */
export const INTRO_LINE: HostLine = {
  audioUrl: "/host/audio/robert-intro.mp3",
  mouthCues: introCues,
  caption: "Welcome, welcome, come in!",
  phrases: [
    { at: 0, text: "Welcome, welcome, come in!" },
    { at: 2.3, text: "My name is Robert Cane III, and I am your host." },
    { at: 7.1, text: "Tonight, you will climb the Christmas ladder all the way to the star!" },
    { at: 12.4, text: "Answer correctly and answer quickly!" },
    { at: 15.2, text: "Those points will skyrocket if you do just that!" },
    { at: 18.6, text: "Is everybody ready? Let's begin!" },
  ],
};

export const INTRODUCE_LINE: HostLine = {
  caption: "I am Robert Cane III!",
};

export const EXPLAIN_LINE: HostLine = {
  caption: "Alrighty folks, gather round. Allow me to explain how this show works!",
};

export const WINNER_LINE: HostLine = {
  caption: "What a show, what a show! Give a huge round of applause for your champion!",
};

export const LECTERN_LINES: HostLine[] = [INTRO_LINE, EXPLAIN_LINE];

export function useOptionalLine(id: string | null, fallback: HostLine): HostLine {
  const [line, setLine] = useState<HostLine>(fallback);
  useEffect(() => {
    setLine(fallback);
    if (!id) return;
    let cancel = false;
    fetch(`/host/lines/${id}.json`)
      .then((res) => (res.ok ? res.json() : null))
      .then((doc: { mouthCues?: MouthCue[] } | null) => {
        if (cancel || !doc?.mouthCues?.length) return;
        setLine({ ...fallback, audioUrl: `/host/lines/${id}.mp3`, mouthCues: doc.mouthCues });
      })
      .catch(() => undefined);
    return () => {
      cancel = true;
    };
  }, [id, fallback]);
  return line;
}

export function useLipSync(audioUrl: string | undefined, cues: MouthCue[] | undefined, active: boolean): {
  shape: MouthShape;
  time: number;
} {
  const [shape, setShape] = useState<MouthShape>("X");
  const [time, setTime] = useState(0);

  useEffect(() => {
    if (!active || !audioUrl) {
      setShape("X");
      setTime(0);
      return;
    }
    let frame = 0;
    let stopped = false;
    let handle: VoiceHandle | null = null;
    const tick = () => {
      if (stopped || !handle) return;
      const now = handle.time();
      const next = mouthAt(cues, now);
      setShape((prev) => (prev === next ? prev : next));
      setTime((prev) => (Math.abs(prev - now) >= 0.08 ? now : prev));
      if (now < handle.duration) frame = window.requestAnimationFrame(tick);
      else setShape("X");
    };
    let starting = false;
    const start = () => {
      if (starting || handle) return;
      starting = true;
      void playVoiceUrl(audioUrl).then((next) => {
        starting = false;
        if (stopped) {
          next?.stop();
          return;
        }
        if (!next) {
          setShape("X");
          return;
        }
        handle = next;
        frame = window.requestAnimationFrame(tick);
      });
    };
    start();
    const stopWatch = onAudioChange(() => {
      if (!stopped && !handle && !isAudioBlocked()) start();
    });
    return () => {
      stopped = true;
      stopWatch();
      window.cancelAnimationFrame(frame);
      handle?.stop();
    };
  }, [active, audioUrl, cues]);

  return { shape, time };
}

export function HostSpeaker({
  line,
  atLeft,
  remote,
  talking,
  onTime,
  mouthOverride,
}: {
  line: HostLine;
  atLeft: boolean;
  remote: "hidden" | "up" | "click";
  talking: boolean;
  onTime?: (time: number) => void;
  /** Mouth driven by another voice track (e.g. Robert reading the projector rules). */
  mouthOverride?: MouthShape;
}) {
  const lip = useLipSync(line.audioUrl, line.mouthCues, talking && Boolean(line.audioUrl) && !mouthOverride);
  const shape = mouthOverride ?? lip.shape;
  const time = lip.time;
  useEffect(() => {
    onTime?.(time);
  }, [onTime, time]);

  return (
    <div className={atLeft ? "show-host at-left" : "show-host"} data-testid="show-host" data-mouth={shape}>
      <RobertRig mouth={mouthOverride ?? (talking && line.audioUrl ? shape : "X")} remote={remote} />
    </div>
  );
}
