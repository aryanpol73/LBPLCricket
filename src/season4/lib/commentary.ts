import { LBPL_RULES, ballLabel, ballRuns, faced, inningsState, isLegal, type Ball } from "@/season4/lib/liveScoring";

/** How a ball looks in an over bar: its short text and its colour group. */
export type ChipKind = "dot" | "run" | "four" | "six" | "wicket" | "extra";
export type Chip = { text: string; kind: ChipKind };

export const ballChip = (b: Ball): Chip => {
  if (b.extra_type === "retired") return { text: "R", kind: "extra" };
  if (b.is_wicket) return { text: ballLabel(b), kind: "wicket" };
  if (b.extra_type) return { text: ballLabel(b), kind: "extra" };
  if (b.runs_bat === 0) return { text: "•", kind: "dot" };
  if (b.runs_bat === 4) return { text: "4", kind: "four" };
  if (b.runs_bat === 6) return { text: "6", kind: "six" };
  return { text: String(b.runs_bat), kind: "run" };
};

const runsWord = (n: number) => (n === 1 ? "1 run" : `${n} runs`);
const plural = (n: number, one: string) => `${n} ${one}${n === 1 ? "" : "s"}`;

/** One ball in the commentary feed. */
export type FeedBall = {
  key: string;
  innings: number;
  /** "6.4": overs and the ball number, as on TV (a wide or no-ball shares the number of the ball still to come) */
  label: string;
  chip: Chip;
  /** "Yash Saoji to Piyush Kherdikar, FOUR" */
  text: string;
};

/** One over of an innings: its balls, runs and the score at the end of it. */
export type Over = {
  key: string;
  innings: number;
  /** 1 for the first over */
  number: number;
  bowlerId: string;
  balls: FeedBall[];
  runs: number;
  wickets: number;
  /** Team score after this over */
  totalRuns: number;
  totalWickets: number;
  /** All six legal balls bowled */
  complete: boolean;
};

const wicketText = (b: Ball, name: (id: string | null) => string, score: string) => {
  const who = name(b.out_player_id ?? b.striker_id);
  const fielder = b.fielder_id ? name(b.fielder_id) : "";
  const how = (() => {
    switch (b.wicket_type) {
      case "bowled": return "Bowled!";
      case "caught": return b.fielder_id && b.fielder_id === b.bowler_id ? "Caught and bowled!" : `Caught by ${fielder || "a substitute"}.`;
      case "lbw": return "LBW!";
      case "run_out": return fielder ? `Run out by ${fielder}.` : "Run out.";
      case "stumped": return fielder ? `Stumped by ${fielder}.` : "Stumped.";
      case "hit_wicket": return "Hit wicket!";
      default: return "";
    }
  })();
  return `OUT! ${how} ${who} ${score}`.replace(/\s+/g, " ").trim();
};

/**
 * Turns the saved balls into overs and commentary lines, in the order they were bowled.
 * Nothing is stored: everything comes from the balls the scorer already taps in.
 */
export const buildCommentary = (balls: Ball[], name: (id: string | null) => string): Over[] => {
  const sorted = [...balls].sort((a, b) => a.innings - b.innings || a.seq - b.seq);
  const overs: Over[] = [];
  let innings = 0;
  let legal = 0;
  let totalRuns = 0;
  let totalWickets = 0;
  let batters = new Map<string, { runs: number; balls: number }>();

  for (const b of sorted) {
    if (b.innings !== innings) {
      innings = b.innings;
      legal = 0;
      totalRuns = 0;
      totalWickets = 0;
      batters = new Map();
    }
    const overIndex = Math.floor(legal / 6);
    let over = overs[overs.length - 1];
    if (!over || over.innings !== innings || over.number !== overIndex + 1) {
      over = { key: `${innings}-${overIndex + 1}`, innings, number: overIndex + 1, bowlerId: b.bowler_id, balls: [], runs: 0, wickets: 0, totalRuns, totalWickets, complete: false };
      overs.push(over);
    }

    const label = `${overIndex}.${(legal % 6) + 1}`;
    const bat = batters.get(b.striker_id) ?? { runs: 0, balls: 0 };
    bat.runs += b.runs_bat;
    if (faced(b)) bat.balls += 1;
    batters.set(b.striker_id, bat);

    const runs = ballRuns(b);
    totalRuns += runs;
    over.runs += runs;
    if (b.is_wicket) {
      totalWickets += 1;
      over.wickets += 1;
    }
    if (isLegal(b)) legal += 1;

    const head = `${name(b.bowler_id)} to ${name(b.striker_id)}`;
    let text: string;
    if (b.extra_type === "retired") {
      text = `${name(b.out_player_id)} retires.`;
    } else {
      const bits: string[] = [];
      if (b.extra_type === "wide") bits.push(b.runs_extra ? `wide, ${runsWord(b.runs_extra)} more` : "wide");
      else if (b.extra_type === "noball") bits.push(b.runs_bat ? `no ball, ${b.runs_bat === 4 ? "FOUR" : b.runs_bat === 6 ? "SIX" : runsWord(b.runs_bat)} off the bat` : "no ball");
      else if (b.extra_type === "bye") bits.push(plural(b.runs_extra, "bye"));
      else if (b.extra_type === "legbye") bits.push(plural(b.runs_extra, "leg bye"));
      else if (b.runs_bat === 4) bits.push("FOUR");
      else if (b.runs_bat === 6) bits.push("SIX");
      else if (!b.is_wicket || b.runs_bat) bits.push(b.runs_bat ? runsWord(b.runs_bat) : "no run");
      if (b.extra_type === "noball" && b.runs_extra) bits.push(`${plural(b.runs_extra, "bye")}`);
      let line = `${head}, ${bits.join(", ")}`.replace(/, $/, "");
      if (b.is_wicket) {
        const outId = b.out_player_id ?? b.striker_id;
        const s = batters.get(outId) ?? { runs: 0, balls: 0 };
        line = `${line.replace(/, $/, "")}. ${wicketText(b, name, `${s.runs} (${s.balls})`)}`.replace(/, \./, ".");
      }
      text = b.free_hit ? `Free hit. ${line}` : line;
    }

    over.balls.push({ key: b.id ?? `${innings}-${b.seq}`, innings, label, chip: ballChip(b), text });
    over.totalRuns = totalRuns;
    over.totalWickets = totalWickets;
    over.complete = legal > 0 && legal % 6 === 0 && Math.floor((legal - 1) / 6) === overIndex;
  }
  return overs;
};

/** The over being bowled now (or the last one): the latest innings' last over. */
export const currentOver = (overs: Over[]): Over | null => overs[overs.length - 1] ?? null;

export type ExtrasSplit = { wides: number; noballs: number; byes: number; legbyes: number; total: number };

/**
 * Extras of each batting team's innings (innings 1 and 2; Super Overs aren't on the scorecard),
 * counted the same way as the scorer's screen (inningsState): wides and no-ball penalty runs,
 * byes (also those run off a no-ball) and leg byes.
 */
export const extrasByTeam = (balls: Ball[]): Map<string, ExtrasSplit> => {
  const out = new Map<string, ExtrasSplit>();
  for (const inn of [1, 2]) {
    const first = balls.find((b) => b.innings === inn);
    if (!first) continue;
    const { extras } = inningsState(balls, inn, LBPL_RULES);
    out.set(first.batting_team_id, { ...extras });
  }
  return out;
};

/** "wd 5, nb 2, b 1, lb 1, pen 5": only the kinds that happened. */
export const extrasText = (e: ExtrasSplit, penaltyRuns = 0): string =>
  [
    ["wd", e.wides],
    ["nb", e.noballs],
    ["b", e.byes],
    ["lb", e.legbyes],
    ["pen", penaltyRuns],
  ]
    .filter(([, n]) => Number(n) > 0)
    .map(([k, n]) => `${k} ${n}`)
    .join(", ");
