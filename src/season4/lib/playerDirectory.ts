import { auroraAt } from "@/season4/lib/statsGlow";

/** One player as the Players page shows them. */
export type DirectoryPlayer = {
  id: string;
  name: string;
  team_id: string | null;
  team_name: string | null;
  matches_played: number | null;
  runs_scored: number | null;
  wickets_taken: number | null;
};

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** "Puneri Yoddhas · 1 match · 33 runs · 2 wkts": team, then only the numbers that aren't zero. */
export const playerLine = (p: DirectoryPlayer): string => {
  const bits = [p.team_name || "Team to be added"];
  if (p.matches_played) bits.push(plural(p.matches_played, "match", "matches"));
  if (p.runs_scored) bits.push(plural(p.runs_scored, "run", "runs"));
  if (p.wickets_taken) bits.push(plural(p.wickets_taken, "wkt", "wkts"));
  return bits.join(" · ");
};

const norm = (s: string) => s.trim().toLowerCase().replace(/\s+/g, " ");

/** Players whose name (or team name) contains the search, in the chosen team ("all" = every team). */
export const filterDirectory = (players: DirectoryPlayer[], query: string, teamId: string): DirectoryPlayer[] => {
  const q = norm(query);
  return players.filter(
    (p) =>
      (teamId === "all" || p.team_id === teamId) &&
      (!q || norm(p.name).includes(q) || norm(p.team_name ?? "").includes(q)),
  );
};

/** A to Z groups by first letter. Names that don't start with a letter go under "#". */
export const groupByLetter = (players: DirectoryPlayer[]): { letter: string; players: DirectoryPlayer[] }[] => {
  const sorted = [...players].sort((a, b) => a.name.localeCompare(b.name, "en", { sensitivity: "base" }));
  const groups = new Map<string, DirectoryPlayer[]>();
  for (const p of sorted) {
    const first = p.name.trim().charAt(0).toUpperCase();
    const letter = /[A-Z]/.test(first) ? first : "#";
    groups.set(letter, [...(groups.get(letter) ?? []), p]);
  }
  return [...groups.entries()].map(([letter, list]) => ({ letter, players: list }));
};

/**
 * Row colour for the n-th player down the page. Colours flow blue → violet → ruby over 12 rows, then
 * back to blue, so a long list keeps changing colour instead of staying ruby.
 */
export const DIRECTORY_WAVE = 12;
export const directoryColour = (index: number): string => {
  const step = ((index % (DIRECTORY_WAVE * 2)) + DIRECTORY_WAVE * 2) % (DIRECTORY_WAVE * 2);
  const t = step < DIRECTORY_WAVE ? step / (DIRECTORY_WAVE - 1) : (DIRECTORY_WAVE * 2 - 1 - step) / (DIRECTORY_WAVE - 1);
  return auroraAt(t);
};
