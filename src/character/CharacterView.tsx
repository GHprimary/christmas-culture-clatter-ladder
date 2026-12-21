import { useId } from "react";
import { describe, type CharacterSpec } from "../../shared/catalog";
import { CAST } from "./cast";
import { CharacterBody } from "./figures";
import { FaceGear, Headwear, Horn } from "./gear";

export function CharacterView({
  spec,
  pose = "idle",
  bob = false,
  className,
}: {
  spec: CharacterSpec;
  pose?: "idle" | "wave";
  bob?: boolean;
  className?: string;
}) {
  const uid = useId().replace(/:/g, "");
  const anchors = CAST[spec.base].anchors;
  const label = describe(spec);
  return (
    <svg
      viewBox="0 -40 240 316"
      preserveAspectRatio="xMidYMax meet"
      className={`${className ?? ""} ${bob ? "bob" : ""}`.trim()}
      role="img"
      aria-label={label}
    >
      <title>{label}</title>
      <CharacterBody spec={spec} pose={pose} />
      <FaceGear spec={spec} a={anchors} uid={uid} />
      <Headwear id={spec.headwear} a={anchors} />
      {spec.base === "narwhal" && <Horn a={anchors} />}
    </svg>
  );
}
