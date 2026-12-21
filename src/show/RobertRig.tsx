import { useEffect, useState } from "react";
import type { MouthShape } from "../../shared/hostMouth";

type Blink = "open" | "half" | "closed";
const BLINKS: Blink[] = ["half", "closed"];
const MOUTHS: MouthShape[] = ["A", "B", "C", "D", "E", "F", "G", "H", "X"];

/** Half, closed, closed, half, about four frames at 30 fps. */
function useBlink(): Blink {
  const [eye, setEye] = useState<Blink>("open");
  useEffect(() => {
    let timer = 0;
    let stopped = false;
    const frames: Blink[] = ["half", "closed", "closed", "half", "open"];
    const wait = () => {
      timer = window.setTimeout(() => {
        if (stopped) return;
        let index = 0;
        const step = () => {
          if (stopped) return;
          setEye(frames[index] ?? "open");
          index += 1;
          if (index < frames.length) timer = window.setTimeout(step, 34);
          else wait();
        };
        step();
      }, 1800 + Math.random() * 2600);
    };
    wait();
    return () => {
      stopped = true;
      window.clearTimeout(timer);
    };
  }, []);
  return eye;
}

/**
 * Layered host. Body, then the head (closed-smile face with the mouth painted out),
 * a blink overlay, one mouth shape, and an optional hand-held projector remote
 * gripped directly inside Robert's raised left hand.
 */
export function RobertRig({
  mouth,
  remote = "hidden",
}: {
  mouth: MouthShape;
  remote?: "hidden" | "up" | "click";
}) {
  const eye = useBlink();
  return (
    <div className="robert-rig" data-testid="robert-rig" data-mouth={mouth} data-blink={eye} data-remote={remote}>
      <img className="robert-body" src={remote !== "hidden" ? "/host/base/body-nohand.png" : "/host/base/body.png"} alt="" />
      {remote !== "hidden" && (
        <div
          className={remote === "click" ? "hand-remote up clicked" : "hand-remote up"}
          data-testid="hand-remote"
          aria-hidden="true"
        >
          <svg viewBox="0 0 180 180" className="hand-remote-svg">
            {/* IR click signal burst when clicking */}
            {remote === "click" && (
              <g className="remote-signal">
                <path d="M138 36 Q152 24 166 28" fill="none" stroke="#9fe6ff" strokeWidth="5" strokeLinecap="round" />
                <path d="M144 48 Q160 40 174 46" fill="none" stroke="#fff3a1" strokeWidth="4.5" strokeLinecap="round" />
                <circle cx="132" cy="40" r="8" fill="#ffffff" opacity="0.95" />
              </g>
            )}
            {/* Closed gripping hand: wrist rising out of the painted cuff, palm behind the remote.
                Robert's painted open hand is removed from body-nohand.png while he holds the remote,
                so no flat fingers stick out beside it. */}
            <g className="grip-hand">
              {/* Wrist + palm rising out of the cuff, behind the remote */}
              <path
                d="M64 214 C58 190 52 160 54 132 C56 104 66 84 84 80 C104 76 124 88 130 108 C136 128 134 156 130 178 C127 194 126 204 126 214 Z"
                fill="#f5c6a5"
                stroke="#111111"
                strokeWidth="5.5"
                strokeLinejoin="round"
              />
              {/* Knuckles of the curled fingers showing along the right side of the remote */}
              <path
                d="M112 92 C126 88 137 97 135 109 C133 119 122 123 111 119 Z"
                fill="#f5c6a5"
                stroke="#111111"
                strokeWidth="5"
                strokeLinejoin="round"
              />
              <path
                d="M117 116 C131 113 140 122 138 133 C136 143 125 146 114 142 Z"
                fill="#f5c6a5"
                stroke="#111111"
                strokeWidth="5"
                strokeLinejoin="round"
              />
              <path
                d="M116 139 C129 137 137 145 135 155 C133 164 123 167 113 163 Z"
                fill="#f0bd9b"
                stroke="#111111"
                strokeWidth="5"
                strokeLinejoin="round"
              />
              {/* Thumb resting along the left side of the remote */}
              <path
                d={
                  remote === "click"
                    ? "M50 124 C44 104 50 84 64 78 C74 74 80 84 75 94 C70 104 66 116 66 130 Z"
                    : "M50 124 C43 102 48 80 62 72 C72 67 79 77 74 88 C69 99 66 114 66 130 Z"
                }
                fill="#f5c6a5"
                stroke="#111111"
                strokeWidth="5.5"
                strokeLinejoin="round"
              />
              {/* Cuff edge line where the wrist meets the sleeve */}
              <path d="M66 190 C84 198 106 198 124 190" fill="none" stroke="#111111" strokeWidth="3.5" strokeLinecap="round" opacity="0.0" />
            </g>
            {/* Sleek cartoon projector remote angled cleanly in Robert's palm pointing right-up */}
            <g transform="rotate(26 88 86)">
              {/* Emitter tip */}
              <rect x="78" y="16" width="20" height="12" rx="5" fill="#d62828" stroke="#120c14" strokeWidth="4.5" />
              {/* Remote body */}
              <rect x="64" y="24" width="48" height="114" rx="14" fill="#232b3e" stroke="#120c14" strokeWidth="5.5" />
              {/* Bevel highlight */}
              <rect x="70" y="30" width="10" height="98" rx="5" fill="#3a4766" opacity="0.65" />
              {/* Indicator LED */}
              <circle cx="88" cy="40" r="4.5" fill={remote === "click" ? "#7df9ff" : "#44d97b"} />
              {/* Main big gold/red click button */}
              <circle
                cx="88"
                cy="68"
                r="13"
                fill={remote === "click" ? "#fff6b0" : "#f2c14e"}
                stroke="#120c14"
                strokeWidth="4"
              />
              {/* Secondary tactile buttons */}
              <rect x="75" y="92" width="10" height="8" rx="3" fill="#89a7cc" stroke="#120c14" strokeWidth="2.5" />
              <rect x="91" y="92" width="10" height="8" rx="3" fill="#89a7cc" stroke="#120c14" strokeWidth="2.5" />
              <rect x="75" y="106" width="26" height="8" rx="3" fill="#5e7699" stroke="#120c14" strokeWidth="2.5" />
            </g>
          </svg>
        </div>
      )}
      <div className="robert-head">
        <img className="robert-layer" src="/host/base/head-nomouth.png" alt="Robert Cane III" />
        {/* All blink and mouth frames stay mounted (preloaded + decoded) and only toggle
            visibility, so swapping frames never flashes an empty box on iOS Safari. */}
        {BLINKS.map((frame) => (
          <img
            key={frame}
            className="robert-layer robert-frame"
            src={`/host/eyes/blink-${frame}.png`}
            alt=""
            style={{ visibility: eye === frame ? "visible" : "hidden" }}
          />
        ))}
        {MOUTHS.map((shape) => (
          <img
            key={shape}
            className="robert-mouth robert-frame"
            src={`/host/mouths/${shape}.png`}
            alt=""
            style={{ visibility: mouth === shape ? "visible" : "hidden" }}
          />
        ))}
      </div>
    </div>
  );
}
