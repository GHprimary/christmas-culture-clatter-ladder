import { QRCodeSVG } from "qrcode.react";
import { useMemo } from "react";

export function SnowGlobe({ joinUrl, code }: { joinUrl: string; code: string }) {
  const flakes = useMemo(
    () =>
      Array.from({ length: 24 }, (_, i) => ({
        id: i,
        left: `${(i * 41 + 7) % 94 + 3}%`,
        delay: `${((i * 0.37) % 4.5).toFixed(2)}s`,
        duration: `${2.8 + (i % 5) * 0.55}s`,
        size: 3 + (i % 4),
        opacity: 0.5 + (i % 4) * 0.13,
      })),
    [],
  );

  return (
    <div className="globe" data-testid="tv-globe">
      <div className="dome">
        {/* Starry winter sky inside glass globe */}
        <div className="dome-sky" aria-hidden="true">
          <span className="gstar s1" />
          <span className="gstar s2" />
          <span className="gstar s3" />
          <span className="gstar s4" />
          <span className="gstar s5" />
          <span className="gstar s6" />
        </div>

        {/* Falling snow inside the glass */}
        <div className="snow" aria-hidden="true">
          {flakes.map((flake) => (
            <span
              key={flake.id}
              className="flake"
              style={{
                left: flake.left,
                width: flake.size,
                height: flake.size,
                opacity: flake.opacity,
                animationDelay: flake.delay,
                animationDuration: flake.duration,
              }}
            />
          ))}
        </div>

        {/* Festive snowy landscape & pine trees inside the globe base */}
        <svg className="dome-scene" viewBox="0 0 240 240" aria-hidden="true">
          {/* Left pine tree */}
          <g transform="translate(26, 134)">
            <rect x="13" y="42" width="6" height="14" rx="2" fill="#5c361d" />
            <polygon points="16,4 2,30 30,30" fill="#18603c" />
            <polygon points="16,16 0,44 32,44" fill="#1d7448" />
            <polygon points="16,4 9,17 23,17" fill="#e9f6ff" />
            <circle cx="11" cy="28" r="2.2" fill="#ff4d5a" />
            <circle cx="21" cy="36" r="2.2" fill="#ffd447" />
          </g>
          {/* Right pine tree */}
          <g transform="translate(182, 132)">
            <rect x="13" y="44" width="6" height="14" rx="2" fill="#5c361d" />
            <polygon points="16,2 2,29 30,29" fill="#165a38" />
            <polygon points="16,15 0,45 32,45" fill="#1f7b4c" />
            <polygon points="16,2 9,16 23,16" fill="#e9f6ff" />
            <circle cx="20" cy="26" r="2.2" fill="#ffd447" />
            <circle cx="11" cy="37" r="2.2" fill="#5ad2ff" />
          </g>
          {/* Rolling snow hills at bottom of globe */}
          <path d="M-10,192 Q55,168 120,184 T250,186 L250,248 L-10,248 Z" fill="#d9eeff" />
          <path d="M-10,202 Q75,184 145,196 T250,195 L250,248 L-10,248 Z" fill="#f7fcff" />
        </svg>

        {/* Crisp scannable QR code */}
        <div className="qr-plate">
          <QRCodeSVG value={joinUrl} size={180} level="M" includeMargin={false} bgColor="#ffffff" fgColor="#0b1838" />
        </div>

        {/* Glossy curved glass highlights & inner refraction */}
        <div className="dome-gloss" aria-hidden="true" />
      </div>

      {/* Classic sculpted wooden & gold snow globe pedestal */}
      <div className="pedestal">
        <div className="pedestal-collar" aria-hidden="true" />
        <div className="pedestal-plaque">
          <div className="room-code" data-testid="room-code">
            {code}
          </div>
          <div className="scan">SCAN TO JOIN</div>
        </div>
        <div className="pedestal-foot" aria-hidden="true" />
      </div>
    </div>
  );
}
