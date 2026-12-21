import finaleFile from "../content/finale.json";
import movieFile from "../content/movie-snapshot.json";
import songFile from "../content/song-snippet.json";

export const MOVIE_ROUND_INDEX = 0;
export const SONG_ROUND_INDEX = 1;
export const FINALE_ROUND_INDEX = 2;

export interface RoundMeta {
  kicker: string;
  title: string;
  titleReadMs: number;
  count: number;
}

const movie = movieFile as { titleReadMs: number; questions: unknown[] };
const songs = songFile as { titleReadMs: number; songs: unknown[] };
const finale = finaleFile as { titleReadMs: number; questionsPerCategory: number };

const ROUNDS: RoundMeta[] = [
  { kicker: "Round 1", title: "Movie Snapshot", titleReadMs: movie.titleReadMs, count: movie.questions.length },
  { kicker: "Round 2", title: "Song Snippet", titleReadMs: songs.titleReadMs, count: songs.songs.length },
  { kicker: "Final Round", title: "The Finale", titleReadMs: finale.titleReadMs, count: finale.questionsPerCategory },
];

export function roundMeta(round: number): RoundMeta {
  return ROUNDS[round] ?? ROUNDS[0]!;
}

export function roundCount(round: number): number {
  return ROUNDS[round]?.count ?? 0;
}

export function hasNextRound(round: number): boolean {
  return round + 1 < ROUNDS.length;
}
