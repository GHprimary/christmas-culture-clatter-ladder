import { Link } from "react-router-dom";
import { DiamondStage } from "../ui/DiamondStage";

export function Home() {
  return (
    <DiamondStage className="home">
      <p className="eyebrow">A family game show</p>
      <h1 className="home-title">Christmas Culture Clatter Ladder</h1>
      <p className="lede">The TV hosts the room. Phones are the controllers.</p>
      <div className="home-actions">
        <Link className="big-link" to="/tv">
          TV screen
        </Link>
        <Link className="big-link alt" to="/play">
          Join on this phone
        </Link>
      </div>
      <Link className="text-link" to="/roster">
        See all characters
      </Link>
    </DiamondStage>
  );
}
