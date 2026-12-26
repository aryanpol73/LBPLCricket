/**
 * Season 4 points table, worked out from the finished league matches.
 *
 * - Groups come from the fixtures: the teams that play each other in a round form a group.
 *   The fixture's group name is used when the admin typed one; otherwise groups are lettered
 *   A, B, C… in match order.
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
  group_name?: string | null;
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
  group_name?: string | null;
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

export interface StandingsGroup {
  name: string;
  rows: StandingRow[];
}

export interface StandingsRound {
  round: number;
  groups: StandingsGroup[];
}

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

/** Teams that played each other in one round, as groups, in match order. */
const groupsOfRound = (matches: StandingsMatch[]) => {
  const parent = new Map<string, string>();
  const find = (x: string): string => {
    const p = parent.get(x) ?? x;
    if (p === x) return x;
    const root = find(p);
    parent.set(x, root);
    return root;
  };
  const union = (a: string, b: string) => {
    if (!parent.has(a)) parent.set(a, a);
    if (!parent.has(b)) parent.set(b, b);
    const ra = find(a);
    const rb = find(b);
    if (ra !== rb) parent.set(rb, ra);
  };
  const sorted = [...matches].sort((a, b) => (a.match_no ?? 0) - (b.match_no ?? 0));
  for (const m of sorted) if (m.team_a_id && m.team_b_id) union(m.team_a_id, m.team_b_id);

  // root -> { teams in first-seen order, typed group name if any, first match number }
  const groups = new Map<string, { teams: string[]; typed: string | null; first: number }>();
  for (const m of sorted) {
    if (!m.team_a_id || !m.team_b_id) continue;
    const root = find(m.team_a_id);
    const g = groups.get(root) ?? { teams: [], typed: null, first: m.match_no ?? 0 };
    for (const t of [m.team_a_id, m.team_b_id]) if (!g.teams.includes(t)) g.teams.push(t);
    if (!g.typed && m.group_name?.trim()) g.typed = m.group_name.trim();
    groups.set(root, g);
  }

  const list = [...groups.values()].sort((a, b) => a.first - b.first);
  const used = new Set(list.map((g) => g.typed).filter(Boolean) as string[]);
  let letter = 0;
  const nextLetter = () => {
    let name: string;
    do name = String.fromCharCode(65 + letter++);
    while (used.has(name));
    used.add(name);
    return name;
  };
  return list.map((g) => ({ name: g.typed ?? nextLetter(), teams: g.teams }));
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

      const groups = groupsOfRound(roundMatches).map((g) => ({
        name: g.name,
        rows: sortRows(g.teams.map((id) => row(id))),
      }));
      // A corrected team that has no fixture in this round yet: show it under its typed group
      const placed = new Set(groups.flatMap((g) => g.rows.map((r) => r.teamId)));
      for (const o of overrides.filter((o) => (o.round ?? 1) === round && !placed.has(o.team_id))) {
        const name = o.group_name?.trim() || "A";
        let g = groups.find((x) => x.name === name);
        if (!g) groups.push((g = { name, rows: [] }));
        g.rows = sortRows([...g.rows, row(o.team_id)]);
      }
      groups.sort((x, y) => x.name.localeCompare(y.name, undefined, { numeric: true }));
      return { round, groups };
    })
    .filter((r) => r.groups.length > 0);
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
