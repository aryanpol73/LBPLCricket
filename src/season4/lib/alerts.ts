/**
 * Season 4 match alerts: which push notifications a scored ball should send, and their words.
 *
 * Kinds, and who gets them by default:
 *   start    match starts               everyone
 *   wicket   a wicket falls             fans of the two teams
 *   innings  innings break / chase set  fans of the two teams
 *   result   match result               everyone
 *   over     end of every over          only people who turned "Every over" on
 * People who skipped choosing a team get start and result for every match (and every over if
 * they turned it on). The server applies this (supabase/functions/s4-push).
 */

export type AlertKind = "start" | "wicket" | "innings" | "over" | "result";

export const ALERT_KINDS: AlertKind[] = ["start", "wicket", "innings", "over", "result"];

export interface Alert {
  kind: AlertKind;
  title: string;
  body: string;
}

/** What a person wants. team_id null = skipped choosing a team. */
export interface AlertPrefs {
  team_id: string | null;
  start: boolean;
  wicket: boolean;
  innings: boolean;
  over: boolean;
  result: boolean;
}

export const defaultPrefs = (teamId: string | null): AlertPrefs => ({
  team_id: teamId,
  start: true,
  wicket: !!teamId,
  innings: !!teamId,
  over: false,
  result: true,
});

/**
 * Does this person get this alert? Fans get their team's alerts; start and result go to everyone
 * who has them on; "every over" follows the person's team, or every match if they skipped.
 */
export const wantsAlert = (prefs: AlertPrefs, kind: AlertKind, teamIds: (string | null)[]) => {
  if (!prefs[kind]) return false;
  const myTeam = !!prefs.team_id && teamIds.includes(prefs.team_id);
  if (kind === "start" || kind === "result") return true;
  if (kind === "over") return !prefs.team_id || myTeam;
  return myTeam;
};

export interface BallInfo {
  is_wicket: boolean;
  extra_type: string | null;
  out_player_id: string | null;
  wicket_type: string | null;
}

export interface InningsInfo {
  innings: number;
  runs: number;
  wickets: number;
  overs: string;
  legalBalls: number;
  overJustEnded: boolean;
  ended: null | "overs" | "all_out" | "target";
}

const score = (team: string, i: InningsInfo) => `${team} ${i.runs}/${i.wickets} (${i.overs} ov)`;

const HOW_OUT: Record<string, string> = {
  bowled: "bowled",
  caught: "caught",
  run_out: "run out",
  stumped: "stumped",
  hit_wicket: "hit wicket",
  lbw: "lbw",
};

/** Alerts for one scored ball. `matchLabel` is e.g. "Match 4: Risers vs Royals". */
export const alertsForBall = (
  ball: BallInfo,
  after: InningsInfo,
  ctx: { matchLabel: string; battingTeam: string; outName: (id: string | null) => string; superOver: boolean },
): Alert[] => {
  const alerts: Alert[] = [];
  if (ball.extra_type === "retired") return alerts;
  const now = score(ctx.battingTeam, after);

  if (ball.is_wicket) {
    const how = ball.wicket_type ? HOW_OUT[ball.wicket_type] ?? ball.wicket_type.replace(/_/g, " ") : "out";
    alerts.push({ kind: "wicket", title: `WICKET! ${ctx.outName(ball.out_player_id)} ${how}`, body: `${now} · ${ctx.matchLabel}` });
  }
  if (after.ended && !ctx.superOver && after.innings === 1) {
    alerts.push({
      kind: "innings",
      title: `Innings break: ${ctx.battingTeam} ${after.runs}/${after.wickets}`,
      body: `Target ${after.runs + 1} in ${ctx.matchLabel}`,
    });
  } else if (after.overJustEnded && !after.ended) {
    alerts.push({ kind: "over", title: `End of over ${Math.floor(after.legalBalls / 6)}`, body: `${now} · ${ctx.matchLabel}` });
  }
  return alerts;
};

export const startAlert = (matchLabel: string, tossText: string): Alert => ({
  kind: "start",
  title: `Match starting: ${matchLabel.replace(/^Match \d+: /, "")}`,
  body: tossText,
});

export const resultAlert = (matchLabel: string, resultText: string): Alert => ({
  kind: "result",
  title: resultText,
  body: matchLabel,
});
