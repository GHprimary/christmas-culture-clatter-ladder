import { FINALE } from "../../shared/finaleRound";

export function VotePad({ picked, onVote }: { picked: number | null; onVote: (category: number) => void }) {
  return (
    <div className="answers" data-testid="votes">
      <p className="eyebrow">The Finale</p>
      <h1>{picked == null ? "Pick a suitcase" : "Vote locked in"}</h1>
      <div className="answer-list">
        {FINALE.categories.map((category, index) => (
          <button
            key={category.id}
            type="button"
            className={picked === index ? "choice right" : "choice"}
            disabled={picked != null}
            data-testid={`vote-${index}`}
            onClick={() => onVote(index)}
          >
            {category.name}
          </button>
        ))}
      </div>
    </div>
  );
}
