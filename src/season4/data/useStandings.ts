import { useEffect, useState } from "react";
import { supabase as db } from "@/integrations/supabase/client";
import { computeStandings, formatFromRules, DEFAULT_FORMAT, type MatchFormat, type PointsOverride, type StandingsMatch, type StandingsRound } from "@/season4/lib/standings";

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
    let timer = 0;
    const load = async () => {
      const [matchesRes, teamsRes, rulesRes, overridesRes] = await Promise.all([
        db.from("s4_matches")
          .select("id, match_no, team_a_id, team_b_id, status, winner_id, round_no, match_phase, group_name, team_a_runs, team_a_wickets, team_a_balls, team_b_runs, team_b_wickets, team_b_balls")
          .order("match_no", { ascending: true }),
        db.from("s4_teams").select("id, name, logo_url"),
        db.from("s4_match_scoring").select("match_id, rules"),
        db.from("s4_points_table").select("team_id, round, group_name, matches_played, wins, losses, ties, points, net_run_rate"),
      ]);
      if (!alive) return;
      const formats = new Map<string, MatchFormat>(
        (rulesRes.data ?? []).map((r) => [r.match_id, formatFromRules(r.rules as { overs_per_innings?: number; players_per_side?: number })]),
      );
      const ms = (matchesRes.data ?? []) as StandingsMatch[];
      setMatches(ms);
      setTeams(teamsRes.data ?? []);
      setRounds(computeStandings(ms, (id) => formats.get(id) ?? DEFAULT_FORMAT, (overridesRes.data ?? []) as PointsOverride[]));
      setLoading(false);
    };
    load();
    const channel = db
      .channel(`s4-standings-${Math.random().toString(36).slice(2)}`)
      // Every scored ball updates the match row: wait for a quiet moment before reloading
      .on("postgres_changes", { event: "*", schema: "public", table: "s4_matches" }, () => {
        window.clearTimeout(timer);
        timer = window.setTimeout(load, 3000);
      })
      .subscribe();
    return () => {
      alive = false;
      window.clearTimeout(timer);
      db.removeChannel(channel);
    };
  }, []);

  return { rounds, teams, matches, loading };
};
