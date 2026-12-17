/**
 * Season 4 awards, worked out from every player's match figures (s4_player_match_stats).
 * They fill in during the season and are final once the final is played.
 */

export interface MatchFigures {
  match_id: string;
  person_id: string;
  team_id: string | null;
  bat_runs: number | null;
  bat_balls: number | null;
  bat_fours: number | null;
  bat_sixes: number | null;
  is_out: boolean | null;
  batted: boolean | null;
  bowl_balls: number | null;
  bowl_runs: number | null;
  bowl_wickets: number | null;
  catches: number | null;
  stumpings: number | null;
  run_outs: number | null;
}

export interface Award {
  key: string;
  title: string;
  /** Short line under the title, how it is decided */
  how: string;
  person_id: string;
  team_id: string | null;
  /** Main figure, e.g. "214 runs" */
  value: string;
  /** Extra detail, e.g. "in 5 innings · SR 168.5" */
  detail?: string;
}

/** Qualifying minimums for the rate awards, sized for 10-over cricket (max 2 overs a bowler). */
export const MIN_BALLS_FOR_STRIKE_RATE = 20;
export const MIN_BALLS_FOR_ECONOMY = 12;

/** Same points as the Stats page MVP list */
export const mvpPoints = (t: { runs: number; wickets: number; catches: number; stumpings: number }) =>
  t.runs + t.wickets * 25 + t.catches * 10 + t.stumpings * 10;

const n = (x: number | null | undefined) => x ?? 0;

const oversText = (balls: number) => `${Math.floor(balls / 6)}${balls % 6 ? `.${balls % 6}` : ""}`;

/** 1 wicket, 2 wickets */
export const count = (k: number, word: string) => `${k} ${k === 1 ? word : `${word}s`}`;
const overs = (balls: number) => (balls === 6 ? "1 over" : `${oversText(balls)} overs`);

interface Totals {
  person_id: string;
  team_id: string | null;
  innings: number;
  runs: number;
  balls: number;
  fours: number;
  sixes: number;
  outs: number;
  bowlBalls: number;
  bowlRuns: number;
  wickets: number;
  catches: number;
  stumpings: number;
  runOuts: number;
}

export const seasonTotals = (rows: MatchFigures[]) => {
  const by = new Map<string, Totals>();
  for (const r of rows) {
    const t =
      by.get(r.person_id) ??
      { person_id: r.person_id, team_id: r.team_id, innings: 0, runs: 0, balls: 0, fours: 0, sixes: 0, outs: 0, bowlBalls: 0, bowlRuns: 0, wickets: 0, catches: 0, stumpings: 0, runOuts: 0 };
    t.team_id = t.team_id ?? r.team_id;
    if (r.batted) t.innings++;
    t.runs += n(r.bat_runs);
    t.balls += n(r.bat_balls);
    t.fours += n(r.bat_fours);
    t.sixes += n(r.bat_sixes);
    if (r.is_out) t.outs++;
    t.bowlBalls += n(r.bowl_balls);
    t.bowlRuns += n(r.bowl_runs);
    t.wickets += n(r.bowl_wickets);
    t.catches += n(r.catches);
    t.stumpings += n(r.stumpings);
    t.runOuts += n(r.run_outs);
    by.set(r.person_id, t);
  }
  return [...by.values()];
};

/** The best player by `score` (higher is better), ties broken by `tie` (higher is better). */
const best = <T,>(list: T[], score: (x: T) => number, tie: (x: T) => number = () => 0) =>
  list.reduce<T | null>((top, x) => {
    if (score(x) <= 0) return top;
    if (!top) return x;
    const d = score(x) - score(top);
    return d > 0 || (d === 0 && tie(x) > tie(top)) ? x : top;
  }, null);

export const computeAwards = (rows: MatchFigures[], potmCounts: Map<string, number> = new Map()): Award[] => {
  const totals = seasonTotals(rows);
  const awards: Award[] = [];
  const add = (a: Award | null) => a && awards.push(a);
  const sr = (t: Totals) => (t.balls ? (t.runs * 100) / t.balls : 0);
  const econ = (t: Totals) => (t.bowlBalls ? (t.bowlRuns * 6) / t.bowlBalls : 99);

  const mvp = best(totals, (t) => mvpPoints(t), (t) => t.runs);
  add(mvp && { key: "mvp", title: "Most Valuable Player", how: "Runs + 25 a wicket + 10 a catch or stumping", person_id: mvp.person_id, team_id: mvp.team_id, value: count(mvpPoints(mvp), "point"), detail: `${count(mvp.runs, "run")} · ${count(mvp.wickets, "wicket")}` });

  const runs = best(totals, (t) => t.runs, (t) => -t.balls);
  add(runs && { key: "runs", title: "Orange Cap: most runs", how: "Total runs this season", person_id: runs.person_id, team_id: runs.team_id, value: count(runs.runs, "run"), detail: `${runs.innings} innings · strike rate ${sr(runs).toFixed(1)}` });

  const wkts = best(totals, (t) => t.wickets, (t) => -t.bowlRuns);
  add(wkts && { key: "wickets", title: "Purple Cap: most wickets", how: "Total wickets this season", person_id: wkts.person_id, team_id: wkts.team_id, value: count(wkts.wickets, "wicket"), detail: `${overs(wkts.bowlBalls)} · ${count(wkts.bowlRuns, "run")} given` });

  const sixes = best(totals, (t) => t.sixes, (t) => t.runs);
  add(sixes && { key: "sixes", title: "Most sixes", how: "Sixes this season", person_id: sixes.person_id, team_id: sixes.team_id, value: count(sixes.sixes, "six").replace("sixs", "sixes") });

  const fours = best(totals, (t) => t.fours, (t) => t.runs);
  add(fours && { key: "fours", title: "Most fours", how: "Fours this season", person_id: fours.person_id, team_id: fours.team_id, value: count(fours.fours, "four") });

  // Single innings
  const hs = best(rows, (r) => n(r.bat_runs), (r) => -n(r.bat_balls));
  add(hs && { key: "high-score", title: "Highest score", how: "Best single innings", person_id: hs.person_id, team_id: hs.team_id, value: `${n(hs.bat_runs)}${hs.is_out ? "" : "*"}`, detail: `off ${count(n(hs.bat_balls), "ball")}` });

  const bb = best(rows, (r) => n(r.bowl_wickets), (r) => -n(r.bowl_runs));
  add(bb && { key: "best-bowling", title: "Best bowling", how: "Best figures in one match", person_id: bb.person_id, team_id: bb.team_id, value: `${n(bb.bowl_wickets)}/${n(bb.bowl_runs)}`, detail: `in ${overs(n(bb.bowl_balls))}` });

  const fastest = best(totals.filter((t) => t.balls >= MIN_BALLS_FOR_STRIKE_RATE), sr, (t) => t.runs);
  add(fastest && { key: "strike-rate", title: "Best strike rate", how: `At least ${MIN_BALLS_FOR_STRIKE_RATE} balls faced`, person_id: fastest.person_id, team_id: fastest.team_id, value: sr(fastest).toFixed(1), detail: `${count(fastest.runs, "run")} off ${fastest.balls} balls` });

  const tight = best(totals.filter((t) => t.bowlBalls >= MIN_BALLS_FOR_ECONOMY), (t) => 100 - econ(t), (t) => t.wickets);
  add(tight && { key: "economy", title: "Best economy", how: `At least ${MIN_BALLS_FOR_ECONOMY / 6} overs bowled`, person_id: tight.person_id, team_id: tight.team_id, value: econ(tight).toFixed(2), detail: `${count(tight.bowlRuns, "run")} in ${overs(tight.bowlBalls)}` });

  const field = best(totals, (t) => t.catches + t.stumpings + t.runOuts, (t) => t.catches);
  add(field && { key: "fielder", title: "Best fielder", how: "Catches + stumpings + run outs", person_id: field.person_id, team_id: field.team_id, value: count(field.catches + field.stumpings + field.runOuts, "dismissal"), detail: `${count(field.catches, "catch").replace("catchs", "catches")} · ${count(field.stumpings, "stumping")} · ${count(field.runOuts, "run out")}` });

  const potm = best([...potmCounts.entries()], ([, c]) => c);
  if (potm) {
    const team = totals.find((t) => t.person_id === potm[0])?.team_id ?? null;
    add({ key: "potm", title: "Most Player of the Match awards", how: "Player of the Match picks", person_id: potm[0], team_id: team, value: count(potm[1], "award") });
  }

  return awards;
};
