export type CurtainPhase = "off" | "closing" | "closed" | "opening" | "open";

export function Curtains({ phase }: { phase: CurtainPhase }) {
  if (phase === "off") return null;
  return (
    <div className={`curtains phase-${phase}`} data-testid="curtains" aria-hidden="true">
      <div className="curtain left">
        <div className="folds" />
        <div className="seam" />
        <div className="hem" />
      </div>
      <div className="curtain right">
        <div className="folds" />
        <div className="seam" />
        <div className="hem" />
      </div>
    </div>
  );
}
