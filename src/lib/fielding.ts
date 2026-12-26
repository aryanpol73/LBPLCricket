export interface FieldingStats {
  /** Team and name together: two Season 3 players can share a scorecard name. */
  key: string;
  name: string;
  team: string;
  catches: number;
  stumpings: number;
  runOuts: number;
  total: number;
}

interface BattingRow {
  dismissal?: string | null;
  how_out?: string | null;
}

/** match_scorecards row; the batting columns are JSON, so they arrive untyped. */
interface ScorecardRow {
  team_a_name: string;
  team_b_name: string;
  team_a_batting: unknown;
  team_b_batting: unknown;
}

const cleanName = (raw: string) => raw.replace(/†/g, "").split(",")[0].trim();

/** Season 3 fielding figures, read from the "how out" text on the scorecards. */
export const fieldingFromScorecards = (scorecards: ScorecardRow[]): FieldingStats[] => {
  const byFielder = new Map<string, FieldingStats>();

  const credit = (rawName: string, team: string, figure: "catches" | "stumpings" | "runOuts") => {
    const name = cleanName(rawName);
    if (name.length < 2) return;
    const key = `${team}|${name}`.toLowerCase();
    const stats = byFielder.get(key) ?? { key, name, team, catches: 0, stumpings: 0, runOuts: 0, total: 0 };
    stats[figure]++;
    stats.total++;
    byFielder.set(key, stats);
  };

  scorecards.forEach((card) => {
    const innings = [
      { batting: card.team_a_batting, team: card.team_b_name },
      { batting: card.team_b_batting, team: card.team_a_name },
    ];
    innings.forEach(({ batting, team }) => {
      ((batting || []) as BattingRow[]).forEach((batter) => {
        const howOut: string = (batter.dismissal || batter.how_out || "").trim();

        // "c Fielder b Bowler", "c&b Bowler", "st †Keeper b Bowler", "run out Fielder / Fielder"
        const caught = howOut.match(/^c\s+(.+?)\s+b\s+/i) || howOut.match(/^c&b\s+(.+)/i);
        const stumped = howOut.match(/^st\s+(.+?)\s+b\s+/i);
        const runOut = howOut.match(/^run out\s+([^/]+)/i);

        if (caught) credit(caught[1], team, "catches");
        else if (stumped) credit(stumped[1], team, "stumpings");
        else if (runOut) credit(runOut[1], team, "runOuts");
      });
    });
  });

  return [...byFielder.values()].sort((a, b) => b.total - a.total);
};

const plain = (text?: string | null) => (text ?? "").toLowerCase().replace(/[^a-z]/g, "");

/** The player a fielding row belongs to, out of the players whose name is close to it. */
export const pickFielder = <P extends { name: string; teams?: { name: string } | null }>(
  stats: Pick<FieldingStats, "name" | "team">,
  players: P[],
): P | null => {
  const sameTeam = players.filter((p) => plain(p.teams?.name) === plain(stats.team));
  const pool = sameTeam.length > 0 ? sameTeam : players;
  const sameName = pool.filter((p) => plain(p.name) === plain(stats.name));
  if (sameName.length === 1) return sameName[0];
  return pool.length === 1 ? pool[0] : null;
};
