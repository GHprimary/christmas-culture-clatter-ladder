/** Rhubarb mouth shapes. X is the resting closed smile. */
export type MouthShape = "A" | "B" | "C" | "D" | "E" | "F" | "G" | "H" | "X";

export interface MouthCue {
  start: number;
  end: number;
  value: MouthShape;
}

/** Mouth shape at an audio clock time. Cues must be sorted by start. */
export function mouthAt(cues: MouthCue[] | undefined, time: number): MouthShape {
  if (!cues?.length || time < 0) return "X";
  let lo = 0;
  let hi = cues.length - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    const cue = cues[mid]!;
    if (time < cue.start) hi = mid - 1;
    else if (time >= cue.end) lo = mid + 1;
    else return cue.value;
  }
  return "X";
}

export interface CaptionPhrase {
  at: number;
  text: string;
}

export function captionAt(phrases: CaptionPhrase[] | undefined, fallback: string, time: number): string {
  if (!phrases?.length) return fallback;
  let text = phrases[0]!.text;
  for (const phrase of phrases) {
    if (time >= phrase.at) text = phrase.text;
  }
  return text;
}
