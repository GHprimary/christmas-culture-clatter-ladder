import { Link } from "react-router-dom";
import { BASE_IDS, BASE_LABELS, DEFAULT_SPEC } from "../../shared/catalog";
import { CharacterView } from "../character/CharacterView";
import { DiamondStage } from "../ui/DiamondStage";

export function Roster() {
  return (
    <DiamondStage className="roster-page">
      <header className="roster-head">
        <h1>The cast</h1>
        <p>Every base character, before hats, glasses, or outfits.</p>
        <Link to="/" className="text-link">
          Back
        </Link>
      </header>
      <div className="roster-grid" data-testid="roster">
        {BASE_IDS.map((id) => (
          <figure key={id} className="roster-card">
            <CharacterView spec={{ ...DEFAULT_SPEC, base: id }} />
            <figcaption>{BASE_LABELS[id]}</figcaption>
          </figure>
        ))}
      </div>
    </DiamondStage>
  );
}
