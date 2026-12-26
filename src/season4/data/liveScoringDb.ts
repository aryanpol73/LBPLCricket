import { supabase } from "@/integrations/supabase/client";
import type { TablesUpdate } from "@/integrations/supabase/types";
import {
  LBPL_RULES, blankFigures, inningsColumns, matchState, playerFigures, withPlaying,
  type Ball, type Crease, type MatchRules, type Penalties,
} from "@/season4/lib/liveScoring";
import { STAT_ROW_KEY } from "@/season4/lib/statRow";

/**
 * Database side of live scoring. s4_balls holds every delivery; s4_match_scoring holds the
 * match's rules and who is at the crease. After every change, sync() rewrites the match
 * totals (s4_matches) and the player figures (s4_player_match_stats) from the balls, so the
 * public scorecard, Stats and player pages show the live numbers. Season 3 is never touched.
 */

export interface Scoring {
  match_id: string;
  rules: MatchRules;
  batting_first_team_id: string | null;
  current_innings: number;
  striker_id: string | null;
  non_striker_id: string | null;
  bowler_id: string | null;
  penalties: Penalties;
  finished: boolean;
}

export interface LiveMatch {
  id: string;
  team_a_id: string | null;
  team_b_id: string | null;
  status: string;
}

const db = supabase;

export const loadScoring = async (matchId: string): Promise<Scoring | null> => {
  const { data, error } = await db.from("s4_match_scoring").select("*").eq("match_id", matchId).maybeSingle();
  if (error) throw error;
  if (!data) return null;
  return {
    ...data,
    // LBPL rule: a wide never gives a free hit, even for a match set up with the old option ticked
    rules: { ...LBPL_RULES, ...((data.rules as object) ?? {}), free_hit_after_wide: false },
    penalties: ((data.penalties as Penalties) ?? {}) as Penalties,
  };
};

export const loadBalls = async (matchId: string): Promise<Ball[]> => {
  const { data, error } = await db.from("s4_balls").select("*").eq("match_id", matchId).order("innings").order("seq");
  if (error) throw error;
  return (data ?? []).map((b) => ({ ...b, bowler_id: b.bowler_id ?? "" })) as Ball[];
};

export const startScoring = async (s: Scoring, tossText: string) => {
  const { error } = await db.from("s4_match_scoring").insert({
    match_id: s.match_id, rules: s.rules as never, batting_first_team_id: s.batting_first_team_id, current_innings: 1,
    penalties: {}, finished: false,
  });
  if (error) throw error;
  const m = await db.from("s4_matches").update({ status: "live", toss_text: tossText || null }).eq("id", s.match_id);
  if (m.error) throw m.error;
};

export const saveScoring = async (matchId: string, patch: Partial<Omit<Scoring, "match_id">>) => {
  const { error } = await db
    .from("s4_match_scoring")
    .update({ ...(patch as Record<string, unknown>), updated_at: new Date().toISOString() })
    .eq("match_id", matchId);
  if (error) throw error;
};

export const insertBall = async (matchId: string, b: Ball): Promise<Ball> => {
  const { id: _id, ...row } = b;
  void _id;
  const { data, error } = await db.from("s4_balls").insert({ ...row, match_id: matchId, bowler_id: b.bowler_id || null }).select("*").single();
  if (error) throw error;
  return { ...data, bowler_id: data.bowler_id ?? "" } as Ball;
};

export const deleteBall = async (id: string) => {
  const { error } = await db.from("s4_balls").delete().eq("id", id);
  if (error) throw error;
};

/** Which team bats in each innings. In a Super Over the team that batted second bats first. */
export const battingTeamFor = (innings: number, battingFirst: string, other: string): string => {
  let bat = battingFirst;
  for (let i = 2; i <= innings; i++) if (i % 2 === 0) bat = bat === battingFirst ? other : battingFirst;
  return bat;
};

/**
 * Rewrites the match totals and every player's figures from the balls.
 * crease = who is in now (a new batter shows as "batted, 0*" before facing).
 */
export const sync = async (
  match: LiveMatch,
  scoring: Scoring,
  balls: Ball[],
  crease: Crease,
  names: (id: string | null) => string,
  teamName: (id: string | null) => string,
) => {
  if (!match.team_a_id || !match.team_b_id || !scoring.batting_first_team_id) return;
  const ms = matchState(balls, scoring.rules, scoring.penalties, 2, teamName);
  const update: TablesUpdate<"s4_matches"> = {};
  for (const inn of ms.innings) {
    const team = battingTeamFor(inn.innings, scoring.batting_first_team_id, scoring.batting_first_team_id === match.team_a_id ? match.team_b_id : match.team_a_id);
    const side = team === match.team_a_id ? "a" : "b";
    if (inn.balls.length > 0 || inn.penaltyRuns > 0) Object.assign(update, inningsColumns(side, inn));
    else Object.assign(update, { [`team_${side}_runs`]: null, [`team_${side}_wickets`]: null, [`team_${side}_balls`]: null, [`team_${side}_extras`]: null });
  }
  if (!scoring.finished) update.status = balls.length > 0 || scoring.current_innings > 1 ? "live" : match.status;
  const m = await db.from("s4_matches").update(update).eq("id", match.id);
  if (m.error) throw m.error;

  const curInnings = scoring.current_innings;
  const battingNow = battingTeamFor(curInnings, scoring.batting_first_team_id, scoring.batting_first_team_id === match.team_a_id ? match.team_b_id : match.team_a_id);
  const atCrease = [crease.striker_id, crease.non_striker_id].filter((x): x is string => !!x).map((person_id) => ({ innings: curInnings, person_id, team_id: battingNow }));
  // Only the two teams of this match (a fixture's team can be changed after the ticks were saved)
  const playing = Object.fromEntries([match.team_a_id, match.team_b_id].map((t) => [t, scoring.rules.playing?.[t] ?? []]));
  const rows = playerFigures(balls, names, atCrease, playing).map((r) => ({ ...r, match_id: match.id }));
  if (rows.length) {
    const up = await db.from("s4_player_match_stats").upsert(rows, { onConflict: STAT_ROW_KEY });
    if (up.error) throw up.error;
  }
  // Players whose only ball was undone: remove their figures for this match
  const keep = rows.map((r) => r.person_id);
  let del = db.from("s4_player_match_stats").delete().eq("match_id", match.id);
  if (keep.length) del = del.not("person_id", "in", `(${keep.join(",")})`);
  const d = await del;
  if (d.error) throw d.error;
};

/**
 * Changes one team's Playing 11 once scoring has started. Only touches people who have done nothing
 * yet: new ones get the match counted, removed ones lose it. Figures already saved stay as they are,
 * so a correction typed in Scorecards after the match is not overwritten.
 */
export const savePlaying = async (scoring: Scoring, teamId: string, ids: string[]): Promise<Scoring> => {
  const removed = (scoring.rules.playing?.[teamId] ?? []).filter((id) => !ids.includes(id));
  const rules = withPlaying(scoring.rules, teamId, ids);
  await saveScoring(scoring.match_id, { rules });
  const added = await db
    .from("s4_player_match_stats")
    .upsert(ids.map((id) => ({ ...blankFigures(id, teamId), match_id: scoring.match_id })), { onConflict: STAT_ROW_KEY, ignoreDuplicates: true });
  if (added.error) throw added.error;
  if (removed.length) {
    const gone = await db
      .from("s4_player_match_stats")
      .delete()
      .eq("match_id", scoring.match_id)
      .in("person_id", removed)
      .match({ batted: false, bowl_balls: 0, catches: 0, stumpings: 0, run_outs: 0 });
    if (gone.error) throw gone.error;
  }
  return { ...scoring, rules };
};

/** Each team's Playing 11 from the other matches, newest match first, for "Same as last match". */
export const loadPlayingLists = async () => {
  const { data, error } = await db
    .from("s4_match_scoring")
    .select<string, { match_id: string; playing: Record<string, string[]> | null }>("match_id, playing:rules->playing")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data ?? [];
};

/** Practice reset: removes every ball, the scoring row, the player figures and the totals of this match. */
export const clearMatch = async (matchId: string) => {
  for (const q of [
    db.from("s4_balls").delete().eq("match_id", matchId),
    db.from("s4_match_scoring").delete().eq("match_id", matchId),
    db.from("s4_player_match_stats").delete().eq("match_id", matchId),
  ]) {
    const { error } = await q;
    if (error) throw error;
  }
  const { error } = await db
    .from("s4_matches")
    .update({
      status: "upcoming", toss_text: null, result_text: null, winner_id: null, player_of_match_id: null,
      team_a_runs: null, team_a_wickets: null, team_a_balls: null, team_a_extras: null,
      team_b_runs: null, team_b_wickets: null, team_b_balls: null, team_b_extras: null,
    })
    .eq("id", matchId);
  if (error) throw error;
};

export const finishMatch = async (matchId: string, winnerId: string | null, resultText: string) => {
  await saveScoring(matchId, { finished: true });
  const { error } = await db.from("s4_matches").update({ status: "completed", winner_id: winnerId, result_text: resultText || null }).eq("id", matchId);
  if (error) throw error;
};
