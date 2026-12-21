import { AnswerBoard } from "./AnswerBoard";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { captionAt } from "../../shared/hostMouth";
import { ZOOM_SCALES, zoomPlacement, zoomStep, type MovieQuestion, type PlayState } from "../../shared/movieRound";
import type { Player } from "../../shared/room";
import { roundMeta } from "../../shared/roundCatalog";
import { HostSpeaker, useOptionalLine, type HostLine } from "./HostSpeaker";

const ROUND_SPOKEN: HostLine[] = [
  {
    caption: "Round one, Movie Snapshot! A famous Christmas movie scene starts zoomed way in. As the camera pulls back, tap the right movie on your phone as fast as you can!",
    phrases: [
      { at: 0, text: "Round one, Movie Snapshot!" },
      { at: 3.0, text: "A famous Christmas movie scene starts zoomed way in!" },
      { at: 7.9, text: "As the camera pulls back, tap the right movie on your phone as fast as you can!" },
      { at: 14.0, text: "The quicker you nail the movie, the bigger your points go!" },
      { at: 18.6, text: "Let's roll!" },
    ],
  },
  {
    caption: "Round two, Song Snippet! All you're going to do is hear four clips of classic Christmas music, starting with just half a second, then longer and longer until the song becomes obvious!",
    phrases: [
      { at: 0, text: "Round two, Song Snippet!" },
      { at: 3.4, text: "Round two: all you're going to do is hear four clips of classic Christmas music!" },
      { at: 11.0, text: "Starting with just half a second, then longer and longer until the song becomes obvious!" },
      { at: 18.3, text: "Tap the song title on your phone the instant you recognize it!" },
      { at: 23.0, text: "The quicker you answer, the more points you get!" },
    ],
  },
  {
    caption: "It is time for the finale! First, vote on your phone to pick a category out of those three mystery Christmas suitcases. Then it's rapid-fire five trivia questions!",
    phrases: [
      { at: 0, text: "It is time for the finale!" },
      { at: 4.1, text: "First, vote on your phone to pick a category out of those three mystery Christmas suitcases!" },
      { at: 10.8, text: "Then, it's rapid-fire five trivia questions!" },
      { at: 14.9, text: "Answer until you get the correct answer." },
      { at: 17.9, text: "An answer correctly delays your next attempt, and you still move down a rung." },
      { at: 23.9, text: "Climb the ladder and take home the crown!" },
    ],
  },
];

const ROUND_BLURBS: string[][] = [
  [
    "Frame starts zoomed way in on a classic Christmas movie",
    "Answer early for up to 1,000 base points × your ladder!",
    "Wrong answer? -100 pts & 2s lockout",
  ],
  [
    "Hear 4 holiday clips: half a second, then longer each time",
    "Recognize the song fast for maximum points!",
    "Miss all 4 clips and you slide down one rung",
  ],
  [
    "Vote on your phone for 1 of 3 mystery suitcases",
    "5 rapid-fire Christmas trivia questions",
    "Answer until you get the correct answer",
    "Answering incorrectly delays your next attempt",
    "Most points at the end wins the crown!",
  ],
];

const ROUND_LINE_IDS = ["round-1", "round-2", "finale-round"];

export function RoundTitle({ round, revealed = true }: { round: number; revealed?: boolean }) {
  const meta = roundMeta(round);
  const spoken = useOptionalLine(ROUND_LINE_IDS[round] ?? null, ROUND_SPOKEN[round] ?? ROUND_SPOKEN[0]!);
  const [spokenAt, setSpokenAt] = useState(0);
  const onTime = useCallback((time: number) => setSpokenAt(time), []);
  const caption = captionAt(spoken.phrases, spoken.caption ?? "", spokenAt);
  const blurbs = ROUND_BLURBS[round] ?? ROUND_BLURBS[0]!;

  useEffect(() => {
    setSpokenAt(0);
  }, [round]);

  return (
    <div className="round-title" data-testid="round-title" data-round={round}>
      <div className="round-title-card">
        <p className="led-kicker">{meta.kicker}</p>
        <h1 className="led">{meta.title}</h1>
        <ul className="round-explain-list" data-testid="round-explain-list">
          {blurbs.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </div>
      <HostSpeaker line={spoken} atLeft remote="hidden" talking={revealed} onTime={onTime} />
      {revealed && caption && (
        <p className="caption round-caption" data-testid="round-caption">
          {caption}
        </p>
      )}
    </div>
  );
}

export function MovieZoom({ question, startedAt }: { question: MovieQuestion; startedAt: number }) {
  const frame = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const [now, setNow] = useState(() => Date.now());
  const [stage, setStage] = useState({ w: 0, h: 0 });
  const [imgState, setImgState] = useState<{ src: string; w: number; h: number }>({
    src: "",
    w: 0,
    h: 0,
  });

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 200);
    return () => window.clearInterval(timer);
  }, []);

  useLayoutEffect(() => {
    const node = frame.current;
    if (!node) return;
    const measure = () => setStage({ w: node.clientWidth, h: node.clientHeight });
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  // Reset image readiness immediately when switching questions, or capture synchronously if already cached
  useLayoutEffect(() => {
    const el = imgRef.current;
    if (el && el.complete && el.naturalWidth > 0 && el.getAttribute("src") === question.image) {
      setImgState({ src: question.image, w: el.naturalWidth, h: el.naturalHeight });
    } else {
      setImgState({ src: question.image, w: 0, h: 0 });
    }
  }, [question.image]);

  const step = zoomStep(Math.max(0, now - startedAt));
  const scale = ZOOM_SCALES[step] ?? 1;
  const ready = imgState.src === question.image && imgState.w > 0 && stage.w > 0;
  const placed = ready ? zoomPlacement({ w: imgState.w, h: imgState.h }, stage, question.focus, scale) : null;

  return (
    <div
      className="zoom-stage"
      ref={frame}
      data-testid="zoom-frame"
      data-zoom-step={step}
      data-zoom-scale={scale}
      data-ready={ready ? "1" : "0"}
    >
      <img
        ref={imgRef}
        key={question.id}
        src={question.image}
        alt=""
        className={step === 0 ? "zoom-img no-trans" : "zoom-img"}
        onLoad={(event) =>
          setImgState({
            src: question.image,
            w: event.currentTarget.naturalWidth,
            h: event.currentTarget.naturalHeight,
          })
        }
        style={
          placed
            ? {
                opacity: 1,
                width: placed.dw,
                height: placed.dh,
                transformOrigin: "0 0",
                transform: `translate(${placed.tx}px, ${placed.ty}px) scale(${scale})`,
              }
            : { opacity: 0 }
        }
      />
    </div>
  );
}

export function QuestionReveal({
  question,
  players,
  play,
}: {
  question: MovieQuestion;
  players: Player[];
  play: PlayState;
}) {
  return (
    <div className="reveal" data-testid="reveal">
      <img className="reveal-still" src={question.image} alt="" />
      <div className="reveal-card">
        <p className="reveal-kicker">The movie was</p>
        <h2>{question.correct}</h2>
        <AnswerBoard players={players} play={play} />
      </div>
    </div>
  );
}
