import type { ReactNode } from "react";

export function DiamondStage({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={`stage ${className ?? ""}`.trim()}>
      <div className="facets" />
      <div className="shimmer" aria-hidden="true" />
      <div className="stage-content">{children}</div>
    </div>
  );
}
