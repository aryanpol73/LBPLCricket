import { matchState, rulesFor, type Ball, type MatchRules, type Penalties } from "@/season4/lib/liveScoring";

export interface ChaseInfo {
  /** Innings being chased in (2, or 4 in a Super Over) */
  innings: number;
  runsNeeded: number;
  ballsLeft: number;
  /** Runs per over so far in this innings; null before the first legal ball */
  currentRate: number | null;
  requiredRate: number;
}

/**
 * Runs needed while chasing, worked out from the balls (Season 4 live scoring).
 * Returns null unless a chasing innings (2nd, or the 2nd half of a Super Over) is under way.
 */
export const chaseInfo = (
  balls: Ball[],
  scoring: { rules: MatchRules; penalties: Penalties; current_innings: number; finished: boolean } | null,
): ChaseInfo | null => {
  if (!scoring || scoring.finished) return null;
  const current = Math.max(scoring.current_innings, ...balls.map((b) => b.innings), 1);
  if (current % 2 !== 0) return null;
  const { current: inn } = matchState(balls, scoring.rules, scoring.penalties, current, () => "");
  if (inn.ended || inn.target == null) return null;
  const totalBalls = rulesFor(current, scoring.rules).overs_per_innings * 6;
  const ballsLeft = totalBalls - inn.legalBalls;
  const runsNeeded = inn.target - inn.runs;
  if (ballsLeft <= 0 || runsNeeded <= 0) return null;
  return {
    innings: current,
    runsNeeded,
    ballsLeft,
    currentRate: inn.legalBalls > 0 ? (inn.runs * 6) / inn.legalBalls : null,
    requiredRate: (runsNeeded * 6) / ballsLeft,
  };
};

/** "Malkapur Risers need 34 runs from 20 balls" */
export const chaseSentence = (team: string, c: Pick<ChaseInfo, "runsNeeded" | "ballsLeft">) =>
  `${team} need ${c.runsNeeded} ${c.runsNeeded === 1 ? "run" : "runs"} from ${c.ballsLeft} ${c.ballsLeft === 1 ? "ball" : "balls"}`;

/** "CRR 11.70 · RRR 10.20 per over" (CRR left out before the first ball) */
export const chaseRates = (c: Pick<ChaseInfo, "currentRate" | "requiredRate">) =>
  `${c.currentRate == null ? "" : `CRR ${c.currentRate.toFixed(2)} · `}RRR ${c.requiredRate.toFixed(2)} per over`;
