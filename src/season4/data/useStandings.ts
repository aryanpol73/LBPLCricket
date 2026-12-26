import { useEffect, useState } from "react";
import { supabase as db } from "@/integrations/supabase/client";
import { computeStandings, formatFromRules, DEFAULT_FORMAT, type MatchFormat, type MatchFormatRules, type PointsOverride, type StandingsMatch, type StandingsRound } from "@/season4/lib/standings";
import { scoreFeed } from "@/season4/data/scoreFeedInstance";

export interface StandingsTeam {
  id: string;
  name: string;
  logo_url: string | null;
}

/**
 * The Season 4 points table, worked out from finished league matches (see lib/standings.ts).
 * Reads only s4_* tables, and reloads when a match changes.
 */
export const useStandings = () => {
  const [rounds, setRounds] = useState<StandingsRound[]>([]);
  const [teams, setTeams] = useState<StandingsTeam[]>([]);
  const [matches, setMatches] = useState<StandingsMatch[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    const load = async () => {
      const [matchesRes, teamsRes, rulesRes, overridesRes] = await Promise.all([
        db.from("s4_matches")
          .select("id, match_no, team_a_id, team_b_id, status, winner_id, round_no, match_phase, group_name, team_a_runs, team_a_wickets, team_a_balls, team_b_runs, team_b_wickets, team_b_balls")
          .order("match_no", { ascending: true }),
        db.from("s4_teams").select("id, name, logo_url"),
        // Only the numbers: the Playing 11 lists in the rules are long and not needed here
        db.from("s4_match_scoring").select<string, { match_id: string } & MatchFormatRules>("match_id, overs_per_innings:rules->overs_per_innings, players_per_side:rules->players_per_side, side_sizes:rules->side_sizes"),
        db.from("s4_points_table").select("team_id, round, group_name, matches_played, wins, losses, ties, points, net_run_rate"),
      ]);
      if (!alive) return;
      const formats = new Map<string, MatchFormat>(
        (rulesRes.data ?? []).map((r) => [r.match_id, formatFromRules(r)]),
      );
      const ms = (matchesRes.data ?? []) as StandingsMatch[];
      setMatches(ms);
      setTeams(teamsRes.data ?? []);
      setRounds(computeStandings(ms, (id) => formats.get(id) ?? DEFAULT_FORMAT, (overridesRes.data ?? []) as PointsOverride[]));
      setLoading(false);
    };
    load();
    // Every scored ball updates the match row: the shared feed tells us (spread out, paused in the background)
    const stop = scoreFeed.subscribe(() => load());
    return () => {
      alive = false;
      stop();
    };
  }, []);

  return { rounds, teams, matches, loading };
};
