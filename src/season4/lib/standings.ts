/**
 * Season 4 points tables, worked out from the finished Stage 1 and Super 12 matches.
 *
 * - Official format: groups only decide who plays whom. Each stage has ONE combined table:
 *   18 teams in Stage 1 (top 12 go through), then a new table of 12 in the Super 12 (top 4).
 *   Teams are ranked by points, then net run rate.
 * - Win 2, loss 0. A tie is settled by a Super Over, so a finished match normally has a winner;
 *   a finished match with no winner (abandoned) gives each team 1.
 * - Net run rate = runs scored ÷ overs faced − runs given ÷ overs bowled. A team that is all out
 *   counts as having faced its full overs (the usual cricket rule). Super Over runs don't count.
 * - A row the admin saved in the Points tab for a team and round replaces the worked-out numbers
 *   for that team (for penalties or corrections). The results list still comes from the matches.
 */

export type Result = "W" | "L" | "T";

export interface StandingsMatch {
  id: string;
  match_no: number | null;
  team_a_id: string | null;
  team_b_id: string | null;
  status: string | null;
  winner_id: string | null;
  round_no: number | null;
  match_phase?: string | null;
  team_a_runs?: number | null;
  team_a_wickets?: number | null;
  team_a_balls?: number | null;
  team_b_runs?: number | null;
  team_b_wickets?: number | null;
  team_b_balls?: number | null;
}

export interface MatchFormat {
  overs: number;
  /** Wickets that end an innings (players per side − 1, as the last man can't bat alone) */
  allOutWickets: number;
  /** Players each team had (team id → count), for a team that played with fewer than 11 */
  sideSizes?: Record<string, number>;
}

export interface PointsOverride {
  team_id: string;
  round: number | null;
  matches_played: number | null;
  wins: number | null;
  losses: number | null;
  ties: number | null;
  points: number | null;
  net_run_rate: number | null;
}

export interface StandingRow {
  teamId: string;
  p: number;
  w: number;
  l: number;
  t: number;
  pts: number;
  nrr: number;
  runsFor: number;
  ballsFaced: number;
  runsAgainst: number;
  ballsBowled: number;
  results: { result: Result; opponentId: string; matchNo: number | null }[];
}

export interface StandingsRound {
  /** 1 = Stage 1, 2 = Super 12 (see TABLE_STAGES) */
  round: number;
  /** Every team of the stage, best first */
  rows: StandingRow[];
}

/** The two stages with a points table: their names, how many teams go through, and to what. */
export const TABLE_STAGES: Record<number, { name: string; note: string; qualify: number; next: string }> = {
  1: { name: "Stage 1", note: "All teams in one table", qualify: 12, next: "the Super 12" },
  2: { name: "Super 12", note: "A new table, points start from zero", qualify: 4, next: "the semi-finals" },
};

export const tableName = (round: number) => TABLE_STAGES[round]?.name ?? `Round ${round}`;

export const DEFAULT_FORMAT: MatchFormat = { overs: 10, allOutWickets: 10 };

export const WIN_POINTS = 2;
export const NO_RESULT_POINTS = 1;

const isLeague = (m: StandingsMatch) =>
  m.match_phase ? m.match_phase.startsWith("league") : (m.round_no ?? 1) <= 2;

const isDone = (m: StandingsMatch) => m.status === "completed";

/** Balls that count for net run rate: the full overs when the side was all out. */
export const nrrBalls = (balls: number, wickets: number, format: MatchFormat, teamId?: string | null) => {
  const side = teamId ? format.sideSizes?.[teamId] : undefined;
  const allOut = side ? Math.min(side - 1, format.allOutWickets) : format.allOutWickets;
  return wickets >= allOut ? format.overs * 6 : balls;
};

export const netRunRate = (runsFor: number, ballsFaced: number, runsAgainst: number, ballsBowled: number) => {
  const forRate = ballsFaced > 0 ? (runsFor * 6) / ballsFaced : 0;
  const againstRate = ballsBowled > 0 ? (runsAgainst * 6) / ballsBowled : 0;
  return Math.round((forRate - againstRate) * 1000) / 1000;
};

const blankRow = (teamId: string): StandingRow => ({
  teamId, p: 0, w: 0, l: 0, t: 0, pts: 0, nrr: 0, runsFor: 0, ballsFaced: 0, runsAgainst: 0, ballsBowled: 0, results: [],
});

export const sortRows = (rows: StandingRow[]) =>
  [...rows].sort((a, b) => b.pts - a.pts || b.nrr - a.nrr || b.w - a.w);

export const computeStandings = (
  matches: StandingsMatch[],
  formatOf: (matchId: string) => MatchFormat = () => DEFAULT_FORMAT,
  overrides: PointsOverride[] = [],
): StandingsRound[] => {
  const league = matches.filter(isLeague);
  const rounds = [...new Set(league.map((m) => m.round_no ?? 1))].sort((a, b) => a - b);

  return rounds
    .map((round) => {
      const roundMatches = league.filter((m) => (m.round_no ?? 1) === round);
      const rows = new Map<string, StandingRow>();
      const row = (id: string) => {
        if (!rows.has(id)) rows.set(id, blankRow(id));
        return rows.get(id)!;
      };

      for (const m of roundMatches.sort((a, b) => (a.match_no ?? 0) - (b.match_no ?? 0))) {
        if (!m.team_a_id || !m.team_b_id) continue;
        const a = row(m.team_a_id);
        const b = row(m.team_b_id);
        if (!isDone(m)) continue;

        a.p++;
        b.p++;
        if (m.winner_id === m.team_a_id || m.winner_id === m.team_b_id) {
          const [win, lose] = m.winner_id === m.team_a_id ? [a, b] : [b, a];
          win.w++;
          win.pts += WIN_POINTS;
          lose.l++;
          win.results.push({ result: "W", opponentId: lose.teamId, matchNo: m.match_no });
          lose.results.push({ result: "L", opponentId: win.teamId, matchNo: m.match_no });
        } else {
          a.t++;
          b.t++;
          a.pts += NO_RESULT_POINTS;
          b.pts += NO_RESULT_POINTS;
          a.results.push({ result: "T", opponentId: b.teamId, matchNo: m.match_no });
          b.results.push({ result: "T", opponentId: a.teamId, matchNo: m.match_no });
        }

        // Net run rate only when both sides batted
        const aBalls = m.team_a_balls ?? 0;
        const bBalls = m.team_b_balls ?? 0;
        if (m.team_a_runs != null && m.team_b_runs != null && aBalls + (m.team_a_wickets ?? 0) > 0 && bBalls + (m.team_b_wickets ?? 0) > 0) {
          const f = formatOf(m.id);
          const aFaced = nrrBalls(aBalls, m.team_a_wickets ?? 0, f, m.team_a_id);
          const bFaced = nrrBalls(bBalls, m.team_b_wickets ?? 0, f, m.team_b_id);
          a.runsFor += m.team_a_runs;
          a.ballsFaced += aFaced;
          a.runsAgainst += m.team_b_runs;
          a.ballsBowled += bFaced;
          b.runsFor += m.team_b_runs;
          b.ballsFaced += bFaced;
          b.runsAgainst += m.team_a_runs;
          b.ballsBowled += aFaced;
        }
      }

      for (const r of rows.values()) r.nrr = netRunRate(r.runsFor, r.ballsFaced, r.runsAgainst, r.ballsBowled);

      // Admin corrections for this round
      for (const o of overrides.filter((o) => (o.round ?? 1) === round)) {
        const r = row(o.team_id);
        r.p = o.matches_played ?? r.p;
        r.w = o.wins ?? r.w;
        r.l = o.losses ?? r.l;
        r.t = o.ties ?? r.t;
        r.pts = o.points ?? r.pts;
        r.nrr = o.net_run_rate ?? r.nrr;
      }

      return { round, rows: sortRows([...rows.values()]) };
    })
    .filter((r) => r.rows.length > 0);
};

/** The parts of a match's live-scoring rules that the points table needs. */
export interface MatchFormatRules {
  overs_per_innings?: number | null;
  players_per_side?: number | null;
  side_sizes?: Record<string, number> | null;
}

/** Match format from the live-scoring rules saved for a match. */
export const formatFromRules = (rules: MatchFormatRules | null | undefined): MatchFormat => ({
  overs: rules?.overs_per_innings || DEFAULT_FORMAT.overs,
  allOutWickets: rules?.players_per_side ? rules.players_per_side - 1 : DEFAULT_FORMAT.allOutWickets,
  sideSizes: rules?.side_sizes ?? undefined,
});
