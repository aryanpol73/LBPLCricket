import { ballsToOvers } from "./overs";
import type { StatRow } from "./statRow";

/**
 * Live ball-by-ball scoring for Season 4.
 *
 * Every delivery is saved as one row (s4_balls). Everything else (the innings totals on
 * s4_matches, each player's figures in s4_player_match_stats, who is on strike, whose over
 * it is, the free hit, the result) is worked out from those rows here, so Undo or a
 * correction fixes every number at once. Nothing in this file talks to the database.
 *
 * Rules follow the LBPL 2027 rule book (see LBPL_RULES); each match can change them.
 * Innings 1 and 2 are the match. Innings 3 and 4 (5 and 6, …) are Super Overs.
 */

/** "retired" is not a delivery: it records a batter retiring between balls. */
export type ExtraType = "wide" | "noball" | "bye" | "legbye" | "retired";
export type WicketType = "bowled" | "caught" | "lbw" | "run_out" | "stumped" | "hit_wicket";

export interface MatchRules {
  overs_per_innings: number;
  /** null = no limit */
  max_overs_per_bowler: number | null;
  /** Each team must use at least this many bowlers (0 = no rule) */
  min_bowlers: number;
  /** Penalty runs for a wide / no-ball */
  wide_runs: number;
  noball_runs: number;
  free_hit_after_wide: boolean;
  free_hit_after_noball: boolean;
  lbw_allowed: boolean;
  players_per_side: number;
  /** false = the last batter can't bat alone, so the innings ends one wicket early */
  last_man_bats: boolean;
  /**
   * The Playing 11 the scorer ticked, team id → person ids. Kept with the match's rules, so it
   * needs no database change. Missing for a match started without one: the whole squad then counts.
   */
  playing?: Record<string, string[]>;
  /** How many each team ticked. Pages that only need the numbers read this and skip the long lists. */
  side_sizes?: Record<string, number>;
}

/**
 * LBPL 2027 rule book: 10 overs (D1.1), no LBW (D2.2), last batter can't bat alone (D2.3),
 * free hit after any no-ball (D3.13), at least 6 bowlers (D3.14), max 2 overs each (D3.15),
 * wides / no-balls per international rules (D3.18): 1 run, and a wide gives no free hit.
 */
export const LBPL_RULES: MatchRules = {
  overs_per_innings: 10,
  max_overs_per_bowler: 2,
  min_bowlers: 6,
  wide_runs: 1,
  noball_runs: 1,
  free_hit_after_wide: false,
  free_hit_after_noball: true,
  lbw_allowed: false,
  players_per_side: 11,
  last_man_bats: false,
};

export const isSuperOver = (innings: number) => innings > 2;

/**
 * Super Over (international rules): one over, the innings ends at 2 wickets.
 * A team that turned up short is all out earlier: with 10 players the innings ends at 9 wickets.
 */
export const rulesFor = (innings: number, rules: MatchRules, battingTeamId?: string | null): MatchRules => {
  if (isSuperOver(innings)) return { ...rules, overs_per_innings: 1, max_overs_per_bowler: 1, min_bowlers: 0, players_per_side: 3, last_man_bats: false };
  const side = battingTeamId ? rules.side_sizes?.[battingTeamId] : undefined;
  return side && side < rules.players_per_side ? { ...rules, players_per_side: side } : rules;
};

export interface Ball {
  id?: string;
  match_id?: string;
  innings: number;
  /** 1, 2, 3… in the order the balls were bowled within the innings */
  seq: number;
  batting_team_id: string;
  bowling_team_id: string;
  /** Who was where when the ball was bowled (so Undo can put them back) */
  striker_id: string;
  non_striker_id: string;
  bowler_id: string;
  /** Runs off the bat (credited to the batter) */
  runs_bat: number;
  /** Runs run or boundary on a wide, bye or leg bye (not the wide / no-ball penalty) */
  runs_extra: number;
  /** The wide / no-ball penalty run(s) */
  penalty: number;
  extra_type: ExtraType | null;
  is_wicket: boolean;
  wicket_type: WicketType | null;
  /** Batter who is out (or who retired) */
  out_player_id: string | null;
  fielder_id: string | null;
  free_hit: boolean;
}

export interface Crease {
  striker_id: string | null;
  non_striker_id: string | null;
  bowler_id: string | null;
}

export const WICKET_LABEL: Record<WicketType, string> = {
  bowled: "Bowled",
  caught: "Caught",
  lbw: "LBW",
  run_out: "Run out",
  stumped: "Stumped",
  hit_wicket: "Hit wicket",
};

/** Wickets the bowler gets credit for. A run out never counts for the bowler. */
export const BOWLER_WICKETS: WicketType[] = ["bowled", "caught", "lbw", "stumped", "hit_wicket"];
export const NEEDS_FIELDER: WicketType[] = ["caught", "run_out", "stumped"];

export const isDelivery = (b: Pick<Ball, "extra_type">) => b.extra_type !== "retired";
export const isLegal = (b: Pick<Ball, "extra_type">) => b.extra_type !== "wide" && b.extra_type !== "noball" && b.extra_type !== "retired";
export const ballRuns = (b: Pick<Ball, "runs_bat" | "runs_extra" | "penalty">) => b.runs_bat + b.runs_extra + b.penalty;
/** Runs charged to the bowler: byes and leg byes are not, wides and no-balls are. */
export const bowlerRuns = (b: Ball) => b.runs_bat + b.penalty + (b.extra_type === "wide" ? b.runs_extra : 0);
/** A ball the batter faced: everything except a wide. */
export const faced = (b: Ball) => isDelivery(b) && b.extra_type !== "wide";

/** How the batter can be out on this delivery. */
export const allowedWickets = (opts: { extra: ExtraType | null; freeHit: boolean; rules: MatchRules }): WicketType[] => {
  if (opts.extra === "noball" || opts.freeHit) return ["run_out"];
  if (opts.extra === "wide") return ["run_out", "stumped"];
  const all: WicketType[] = ["bowled", "caught", "lbw", "run_out", "stumped", "hit_wicket"];
  return all.filter((w) => w !== "lbw" || opts.rules.lbw_allowed);
};

export const maxWickets = (rules: MatchRules) => (rules.last_man_bats ? rules.players_per_side : rules.players_per_side - 1);

export interface InningsState {
  innings: number;
  rules: MatchRules;
  batting_team_id: string | null;
  bowling_team_id: string | null;
  runs: number;
  wickets: number;
  legalBalls: number;
  extras: { wides: number; noballs: number; byes: number; legbyes: number; total: number };
  /** Penalty runs awarded to the batting side (e.g. 5 runs), added to the total */
  penaltyRuns: number;
  overs: string;
  /** Balls of the over being bowled (or the over that just ended) */
  thisOver: Ball[];
  /** Did the last delivery complete an over? */
  overJustEnded: boolean;
  /** Is the next ball a free hit? */
  freeHitNext: boolean;
  /** Why the innings is over, or null while it continues */
  ended: null | "overs" | "all_out" | "target";
  /** Bowler of the last completed over (can't bowl the next one) */
  lastOverBowler: string | null;
  /** Target to win (chasing innings only) */
  target: number | null;
  /** Players out in this innings, and players retired and not yet back */
  out: string[];
  retired: string[];
  /** Batters who have been in (in batting order) */
  battedOrder: string[];
  balls: Ball[];
}

/** Works out one innings from its balls. target = runs needed to win (chasing innings only). */
export const inningsState = (
  allBalls: Ball[],
  innings: number,
  matchRules: MatchRules,
  opts: { target?: number | null; penaltyRuns?: number } = {},
): InningsState => {
  const balls = allBalls.filter((b) => b.innings === innings).sort((x, y) => x.seq - y.seq);
  const rules = rulesFor(innings, matchRules, balls[0]?.batting_team_id);
  const penaltyRuns = opts.penaltyRuns ?? 0;
  let runs = penaltyRuns, wickets = 0, legalBalls = 0;
  const extras = { wides: 0, noballs: 0, byes: 0, legbyes: 0, total: 0 };
  let lastOverBowler: string | null = null;
  let overStartIdx = 0;
  const out: string[] = [];
  const retired = new Set<string>();
  const battedOrder: string[] = [];
  const comeIn = (id: string) => {
    if (!battedOrder.includes(id)) battedOrder.push(id);
    retired.delete(id);
  };

  balls.forEach((b, i) => {
    if (b.extra_type === "retired") {
      if (b.out_player_id) retired.add(b.out_player_id);
      return;
    }
    comeIn(b.striker_id);
    comeIn(b.non_striker_id);
    runs += ballRuns(b);
    if (b.is_wicket) {
      wickets += 1;
      if (b.out_player_id) out.push(b.out_player_id);
    }
    if (b.extra_type === "wide") extras.wides += b.penalty + b.runs_extra;
    if (b.extra_type === "noball") { extras.noballs += b.penalty; extras.byes += b.runs_extra; }
    if (b.extra_type === "bye") extras.byes += b.runs_extra;
    if (b.extra_type === "legbye") extras.legbyes += b.runs_extra;
    if (isLegal(b)) {
      legalBalls += 1;
      if (legalBalls % 6 === 0) {
        lastOverBowler = b.bowler_id;
        overStartIdx = i + 1;
      }
    }
  });
  extras.total = extras.wides + extras.noballs + extras.byes + extras.legbyes;

  const deliveries = balls.filter(isDelivery);
  const last = deliveries[deliveries.length - 1];
  const overJustEnded = !!last && isLegal(last) && legalBalls % 6 === 0;
  const thisOver = (overJustEnded ? (() => {
    // the over that just ended: from the ball after the previous completed over
    let count = 0, start = 0;
    balls.forEach((b, i) => { if (isLegal(b)) { count += 1; if (count % 6 === 0 && count < legalBalls) start = i + 1; } });
    return balls.slice(start);
  })() : balls.slice(overStartIdx)).filter(isDelivery);

  // D3.13: a free hit follows any no-ball, and carries on if the free-hit ball is a wide or no-ball
  const freeHitNext =
    !!last &&
    ((last.extra_type === "noball" && rules.free_hit_after_noball) ||
      (last.extra_type === "wide" && (rules.free_hit_after_wide || last.free_hit)));

  const target = opts.target ?? null;
  let ended: InningsState["ended"] = null;
  if (target != null && runs >= target) ended = "target";
  else if (wickets >= maxWickets(rules)) ended = "all_out";
  else if (legalBalls >= rules.overs_per_innings * 6) ended = "overs";

  return {
    innings,
    rules,
    batting_team_id: balls[0]?.batting_team_id ?? null,
    bowling_team_id: balls[0]?.bowling_team_id ?? null,
    runs, wickets, legalBalls, extras, penaltyRuns, overs: ballsToOvers(legalBalls), thisOver, overJustEnded,
    freeHitNext: freeHitNext && !ended, ended, lastOverBowler, target,
    out, retired: [...retired], battedOrder, balls,
  };
};

/** Where everyone is after this ball: odd runs swap ends, the end of an over swaps ends (D2.4), an out or retired batter leaves an empty spot. */
export const creaseAfter = (ball: Ball, stateAfter: Pick<InningsState, "overJustEnded" | "ended">): Crease => {
  let striker: string | null = ball.striker_id;
  let nonStriker: string | null = ball.non_striker_id;
  if (ball.extra_type === "retired") {
    if (striker === ball.out_player_id) striker = null;
    else if (nonStriker === ball.out_player_id) nonStriker = null;
    return { striker_id: striker, non_striker_id: nonStriker, bowler_id: ball.bowler_id || null };
  }
  if ((ball.runs_bat + ball.runs_extra) % 2 === 1) [striker, nonStriker] = [nonStriker, striker];
  if (ball.is_wicket && ball.out_player_id) {
    if (striker === ball.out_player_id) striker = null;
    else if (nonStriker === ball.out_player_id) nonStriker = null;
  }
  if (stateAfter.overJustEnded && !stateAfter.ended) [striker, nonStriker] = [nonStriker, striker];
  return { striker_id: striker, non_striker_id: nonStriker, bowler_id: stateAfter.overJustEnded ? null : ball.bowler_id };
};

/** Legal balls each bowler has bowled in this innings. */
export const bowlerBalls = (state: InningsState) => {
  const m = new Map<string, number>();
  for (const b of state.balls) if (isLegal(b)) m.set(b.bowler_id, (m.get(b.bowler_id) ?? 0) + 1);
  return m;
};

/**
 * Why this bowler can't bowl the next over, or null if they can.
 * - Nobody bowls two overs in a row.
 * - Nobody bowls more than max_overs_per_bowler (D3.15: 2).
 * - Enough overs must be left for min_bowlers different bowlers (D3.14: 6, so 2-2-2-2-1-1).
 */
export const bowlerBlocked = (personId: string, state: InningsState): string | null => {
  const rules = state.rules;
  const midOver = state.legalBalls % 6 !== 0;
  if (midOver) return null; // finishing an over (e.g. after an injury) is always allowed
  if (state.legalBalls > 0 && state.lastOverBowler === personId) return "Bowled the last over";
  const done = bowlerBalls(state);
  const oversDone = Math.ceil((done.get(personId) ?? 0) / 6);
  if (rules.max_overs_per_bowler != null && oversDone >= rules.max_overs_per_bowler) return `Has bowled ${rules.max_overs_per_bowler} overs`;
  if (rules.min_bowlers > 0 && done.has(personId)) {
    const used = done.size;
    const oversLeftAfterThis = rules.overs_per_innings - Math.floor(state.legalBalls / 6) - 1;
    if (rules.min_bowlers - used > oversLeftAfterThis) return `A new bowler is needed (at least ${rules.min_bowlers} bowlers)`;
  }
  return null;
};

/** Short text for one ball in the "This over" strip: 4, W, wd, nb+4, 2lb… */
export const ballLabel = (b: Ball) => {
  const w = b.is_wicket ? "W" : "";
  switch (b.extra_type) {
    case "wide": return `${b.runs_extra > 0 ? b.runs_extra + b.penalty : ""}wd${w ? "+W" : ""}`;
    case "noball": return `nb${b.runs_bat ? `+${b.runs_bat}` : ""}${b.runs_extra ? `+${b.runs_extra}b` : ""}${w ? "+W" : ""}`;
    case "bye": return `${b.runs_extra}b${w ? "+W" : ""}`;
    case "legbye": return `${b.runs_extra}lb${w ? "+W" : ""}`;
    case "retired": return "ret";
    default: return w ? (b.runs_bat ? `${b.runs_bat}+W` : "W") : String(b.runs_bat);
  }
};

/** "c Rahul b Amit", "run out (Rahul)", "b Amit" … in the style the scorecard already uses. */
export const howOutText = (b: Ball, name: (id: string | null) => string) => {
  const bowler = name(b.bowler_id);
  const fielder = b.fielder_id ? name(b.fielder_id) : "";
  switch (b.wicket_type) {
    case "bowled": return `b ${bowler}`;
    case "caught": return b.fielder_id === b.bowler_id ? `c & b ${bowler}` : `c ${fielder || "sub"} b ${bowler}`;
    case "lbw": return `lbw b ${bowler}`;
    case "run_out": return fielder ? `run out (${fielder})` : "run out";
    case "stumped": return `st ${fielder || "keeper"} b ${bowler}`;
    case "hit_wicket": return `hit wicket b ${bowler}`;
    default: return "out";
  }
};

type Row = Omit<StatRow, "match_id">;

/** Played in the match without batting, bowling or taking a catch: counts as a match, all figures 0. */
export const blankFigures = (person_id: string, team_id: string): Row => ({
  person_id, team_id, batted: false, batting_position: null, bat_runs: 0, bat_balls: 0, bat_fours: 0, bat_sixes: 0,
  is_out: false, how_out: null, bowling_position: null, bowl_balls: 0, bowl_maidens: 0, bowl_runs: 0, bowl_wickets: 0,
  catches: 0, stumpings: 0, run_outs: 0,
});

/** The rules with one team's Playing 11 set. */
export const withPlaying = (rules: MatchRules, teamId: string, ids: string[]): MatchRules => ({
  ...rules,
  playing: { ...rules.playing, [teamId]: ids },
  side_sizes: { ...rules.side_sizes, [teamId]: ids.length },
});

/** The squad members who play in this match. The whole squad when no Playing 11 was ticked. */
export const onlyPlaying = <T extends { id: string }>(squad: T[], rules: MatchRules | null | undefined, teamId: string | null | undefined): T[] => {
  const ids = teamId ? rules?.playing?.[teamId] : undefined;
  return ids?.length ? squad.filter((p) => ids.includes(p.id)) : squad;
};

/** Everyone who has batted, bowled or fielded a dismissal so far, so they can't be left out of the Playing 11. */
export const tookPart = (balls: Ball[], crease?: Crease): Set<string> =>
  new Set(
    [
      ...balls.flatMap((b) => [b.striker_id, b.non_striker_id, b.bowler_id, b.out_player_id, b.fielder_id]),
      ...(crease ? [crease.striker_id, crease.non_striker_id, crease.bowler_id] : []),
    ].filter((id): id is string => !!id),
  );

/**
 * Each player's figures for the match (innings 1 and 2 only: Super Over runs and wickets
 * don't count in player stats, as in international cricket).
 * atCrease: batters who are in but haven't faced yet (they still show as "batted, 0*").
 * playing: each team's Playing 11, so all of them get the match counted.
 */
export const playerFigures = (
  allBalls: Ball[],
  name: (id: string | null) => string,
  atCrease: { innings: number; person_id: string; team_id: string }[] = [],
  playing: Record<string, string[]> = {},
): Row[] => {
  const rows = new Map<string, Row>();
  const row = (id: string, team: string) => {
    if (!rows.has(id)) rows.set(id, blankFigures(id, team));
    return rows.get(id)!;
  };
  const balls = allBalls.filter((b) => !isSuperOver(b.innings)).sort((x, y) => x.innings - y.innings || x.seq - y.seq);
  const batOrder = new Map<number, string[]>();
  const bowlOrder = new Map<number, string[]>();
  const comeIn = (innings: number, id: string, team: string) => {
    const list = batOrder.get(innings) ?? [];
    if (!list.includes(id)) list.push(id);
    batOrder.set(innings, list);
    const r = row(id, team);
    r.batted = true;
    r.batting_position = list.indexOf(id) + 1;
    if (r.how_out === "retired" && !r.is_out) r.how_out = null; // came back in
  };

  // runs per bowler per over, for maidens
  const overs = new Map<string, { bowler: string; legal: number; runs: number; mixed: boolean }>();
  const legalCount = new Map<number, number>();

  for (const b of balls) {
    if (b.extra_type === "retired") {
      if (b.out_player_id) {
        const r = row(b.out_player_id, b.batting_team_id);
        if (!r.is_out) r.how_out = "retired";
      }
      continue;
    }
    comeIn(b.innings, b.striker_id, b.batting_team_id);
    comeIn(b.innings, b.non_striker_id, b.batting_team_id);

    const bat = row(b.striker_id, b.batting_team_id);
    bat.bat_runs += b.runs_bat;
    if (faced(b)) bat.bat_balls += 1;
    if (b.runs_bat === 4) bat.bat_fours += 1;
    if (b.runs_bat === 6) bat.bat_sixes += 1;

    const bowl = row(b.bowler_id, b.bowling_team_id);
    const bl = bowlOrder.get(b.innings) ?? [];
    if (!bl.includes(b.bowler_id)) bl.push(b.bowler_id);
    bowlOrder.set(b.innings, bl);
    bowl.bowling_position = bl.indexOf(b.bowler_id) + 1;
    if (isLegal(b)) bowl.bowl_balls += 1;
    bowl.bowl_runs += bowlerRuns(b);

    const overNo = Math.floor((legalCount.get(b.innings) ?? 0) / 6);
    const key = `${b.innings}:${overNo}`;
    const o = overs.get(key) ?? { bowler: b.bowler_id, legal: 0, runs: 0, mixed: false };
    if (o.bowler !== b.bowler_id) o.mixed = true;
    if (isLegal(b)) o.legal += 1;
    o.runs += bowlerRuns(b);
    overs.set(key, o);
    if (isLegal(b)) legalCount.set(b.innings, (legalCount.get(b.innings) ?? 0) + 1);

    if (b.is_wicket && b.out_player_id) {
      const out = row(b.out_player_id, b.batting_team_id);
      out.is_out = true;
      out.how_out = howOutText(b, name);
      if (b.wicket_type && BOWLER_WICKETS.includes(b.wicket_type)) bowl.bowl_wickets += 1;
      if (b.fielder_id) {
        const f = row(b.fielder_id, b.bowling_team_id);
        if (b.wicket_type === "caught") f.catches += 1;
        if (b.wicket_type === "stumped") f.stumpings += 1;
        if (b.wicket_type === "run_out") f.run_outs += 1;
      }
    }
  }
  for (const o of overs.values()) if (!o.mixed && o.legal === 6 && o.runs === 0) rows.get(o.bowler)!.bowl_maidens += 1;

  for (const c of atCrease) if (!isSuperOver(c.innings)) comeIn(c.innings, c.person_id, c.team_id);
  for (const [team, ids] of Object.entries(playing)) for (const id of ids) row(id, team);

  return [...rows.values()];
};

/** "Pune won by 12 runs" / "Mumbai won by 4 wickets" / "Match tied". first/second = the two innings that decide it. */
export const resultOf = (
  first: InningsState,
  second: InningsState,
  name: (teamId: string | null) => string,
): { winner_id: string | null; text: string; tied: boolean } => {
  const so = isSuperOver(second.innings) ? " (Super Over)" : "";
  if (second.runs > first.runs) {
    if (so) return { winner_id: second.batting_team_id, text: `${name(second.batting_team_id)} won the Super Over`, tied: false };
    const left = maxWickets(second.rules) - second.wickets;
    return { winner_id: second.batting_team_id, text: `${name(second.batting_team_id)} won by ${left} wicket${left === 1 ? "" : "s"}`, tied: false };
  }
  if (second.runs < first.runs) {
    if (so) return { winner_id: first.batting_team_id, text: `${name(first.batting_team_id)} won the Super Over`, tied: false };
    const by = first.runs - second.runs;
    return { winner_id: first.batting_team_id, text: `${name(first.batting_team_id)} won by ${by} run${by === 1 ? "" : "s"}`, tied: false };
  }
  return { winner_id: null, text: so ? "Super Over tied" : "Match tied", tied: true };
};

/** The columns of s4_matches for one innings, so the public score cards update. */
export const inningsColumns = (side: "a" | "b", s: InningsState) => ({
  [`team_${side}_runs`]: s.runs,
  [`team_${side}_wickets`]: s.wickets,
  [`team_${side}_balls`]: s.legalBalls,
  [`team_${side}_extras`]: s.extras.total + s.penaltyRuns,
});

/** Penalty runs (e.g. 5 for a slow innings, D1.8) are kept per innings: { "1": 5 }. */
export type Penalties = Record<string, number>;

/**
 * The whole match from its balls: every innings played so far, the target, and the result once decided.
 * battingFirst = team that bats in innings 1; the other bats in innings 2. In a Super Over the team
 * that batted second bats first (international rules).
 */
export const matchState = (
  balls: Ball[],
  rules: MatchRules,
  penalties: Penalties,
  current: number,
  name: (teamId: string | null) => string,
) => {
  const innings: InningsState[] = [];
  for (let i = 1; i <= Math.max(current, 1); i++) {
    const chasing = i % 2 === 0;
    const target = chasing ? innings[i - 2].runs + 1 : null;
    innings.push(inningsState(balls, i, rules, { target, penaltyRuns: penalties[String(i)] ?? 0 }));
  }
  const cur = innings[innings.length - 1];
  let result: ReturnType<typeof resultOf> | null = null;
  if (cur.innings % 2 === 0 && cur.ended) result = resultOf(innings[innings.length - 2], cur, name);
  return { innings, current: cur, result };
};
