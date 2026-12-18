import { useEffect, useState } from "react";
import { Card } from "@/season4/components/ui/card";
import { Trophy, Target, Shield, Star, TrendingUp } from "lucide-react";
import { supabase } from "@/season4/data/client";
import { loadSeason4Fielding } from "@/season4/data/fielding";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/season4/components/ui/tabs";
import { Button } from "@/season4/components/ui/button";
import { Link, useNavigate } from "react-router-dom";
import { LeaderList, type LeaderEntry } from "@/season4/components/s4/StatsLeaderboard";
import { usePeopleProfiles } from "@/season4/data/profiles";
import { useScoreUpdates } from "@/season4/data/useScoreUpdates";

interface Player {
  id: string;
  name: string;
  runs_scored: number | null;
  batting_average: number | null;
  strike_rate: number | null;
  wickets_taken: number | null;
  bowling_average: number | null;
  economy_rate: number | null;
  catches: number | null;
  stumpings: number | null;
  matches_played: number | null;
  team_name: string | null;
}

interface FieldingStats {
  name: string;
  catches: number;
  stumpings: number;
  runOuts: number;
  total: number;
}

export const StatsPreview = () => {
  const [battingLeaders, setBattingLeaders] = useState<Player[]>([]);
  const [bowlingLeaders, setBowlingLeaders] = useState<Player[]>([]);
  const [fieldingStats, setFieldingStats] = useState<FieldingStats[]>([]);
  const [mvpLeaders, setMvpLeaders] = useState<Player[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("batting");
  const profiles = usePeopleProfiles().data;
  const navigate = useNavigate();

  useEffect(() => {
    loadStats();
  }, []);

  // Refresh while a match is being scored, so the leaders change with the score
  useScoreUpdates(() => loadStats());

  const calculateMVPScore = (p: Player) => {
    return (p.runs_scored ?? 0) + (p.wickets_taken ?? 0) * 25 + (p.catches ?? 0) * 10 + (p.stumpings ?? 0) * 10;
  };

  const loadStats = async () => {
    try {
      const [battingRes, bowlingRes, allPlayersRes] = await Promise.all([
        supabase
          .from('players')
          .select('id, name, runs_scored, batting_average, strike_rate, wickets_taken, bowling_average, economy_rate, catches, stumpings, matches_played, teams!inner(name)')
          .gt('runs_scored', 0)
          .order('runs_scored', { ascending: false })
          .limit(5),
        supabase
          .from('players')
          .select('id, name, runs_scored, batting_average, strike_rate, wickets_taken, bowling_average, economy_rate, catches, stumpings, matches_played, teams!inner(name)')
          .gt('wickets_taken', 0)
          .order('wickets_taken', { ascending: false })
          .limit(5),
        supabase
          .from('players')
          .select('id, name, runs_scored, batting_average, strike_rate, wickets_taken, bowling_average, economy_rate, catches, stumpings, matches_played, teams!inner(name)')
      ]);

      const mapPlayerData = (data: any[]): Player[] => {
        return (data || []).map(p => ({
          id: p.id,
          name: p.name,
          runs_scored: p.runs_scored,
          batting_average: p.batting_average,
          strike_rate: p.strike_rate,
          wickets_taken: p.wickets_taken,
          bowling_average: p.bowling_average,
          economy_rate: p.economy_rate,
          catches: p.catches,
          stumpings: p.stumpings,
          matches_played: p.matches_played,
          team_name: p.teams?.name || null
        }));
      };

      setBattingLeaders(mapPlayerData(battingRes.data || []));
      setBowlingLeaders(mapPlayerData(bowlingRes.data || []));
      // Season 4: fielding comes from the saved match stats, not from dismissal text
      setFieldingStats((await loadSeason4Fielding()).slice(0, 5));
      
      const allPlayers = mapPlayerData(allPlayersRes.data || []);
      const mvpSorted = allPlayers
        .filter(p => calculateMVPScore(p) > 0)
        .sort((a, b) => calculateMVPScore(b) - calculateMVPScore(a))
        .slice(0, 5);
      setMvpLeaders(mvpSorted);
    } catch (error) {
      console.error('Error loading stats:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="w-10 h-10 border-4 border-secondary/30 border-t-s4-violet rounded-full animate-spin" />
      </div>
    );
  }

  const hasData = battingLeaders.length > 0 || bowlingLeaders.length > 0;

  if (!hasData) {
    return (
      <Card className="p-8 text-center">
        <Trophy className="mx-auto mb-4 text-s4-sky" size={48} />
        <p className="text-muted-foreground text-lg">Statistics will be available once the tournament starts</p>
      </Card>
    );
  }

  const photoByName = new Map<string, string>();
  profiles?.forEach((pr) => {
    if (pr.photo_url && pr.full_name) photoByName.set(pr.full_name.trim().toLowerCase(), pr.photo_url);
  });
  const photoOf = (id: string | null, name: string) =>
    (id ? profiles?.get(id)?.photo_url : undefined) ?? photoByName.get(name.trim().toLowerCase()) ?? null;
  const openStats = () => navigate("/stats");

  const rows = (players: Player[], value: (p: Player) => number, label: string): LeaderEntry[] =>
    players.map((p, i) => ({
      key: p.id,
      rank: i + 1,
      name: p.name,
      team: p.team_name ?? "",
      value: value(p),
      label,
      photoUrl: photoOf(p.id, p.name),
      onClick: openStats,
    }));

  const fieldingRows: LeaderEntry[] = fieldingStats.map((f, i) => ({
    key: f.name,
    rank: i + 1,
    name: f.name,
    team: `Catches ${f.catches} · Stumpings ${f.stumpings} · Run outs ${f.runOuts}`,
    value: f.total,
    label: "Dismissals",
    photoUrl: photoOf(null, f.name),
    onClick: openStats,
  }));

  return (
    <div className="space-y-6">
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="w-full grid grid-cols-4 bg-s4-card border border-secondary/20 mb-4">
          <TabsTrigger 
            value="batting" 
            className="flex gap-1 items-center text-xs sm:text-sm"
          >
            <TrendingUp className="w-3 h-3 sm:w-4 sm:h-4" />
            <span className="hidden sm:inline">Batting</span>
            <span className="sm:hidden">BAT</span>
          </TabsTrigger>
          <TabsTrigger 
            value="bowling"
            className="flex gap-1 items-center text-xs sm:text-sm"
          >
            <Target className="w-3 h-3 sm:w-4 sm:h-4" />
            <span className="hidden sm:inline">Bowling</span>
            <span className="sm:hidden">BOWL</span>
          </TabsTrigger>
          <TabsTrigger 
            value="fielding"
            className="flex gap-1 items-center text-xs sm:text-sm"
          >
            <Shield className="w-3 h-3 sm:w-4 sm:h-4" />
            <span className="hidden sm:inline">Fielding</span>
            <span className="sm:hidden">FIELD</span>
          </TabsTrigger>
          <TabsTrigger 
            value="mvp"
            className="flex gap-1 items-center text-xs sm:text-sm"
          >
            <Star className="w-3 h-3 sm:w-4 sm:h-4" />
            <span>MVP</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="batting" className="mt-0 space-y-2">
          <LeaderList fromBlue entries={rows(battingLeaders, (p) => p.runs_scored ?? 0, "Runs")} />
        </TabsContent>

        <TabsContent value="bowling" className="mt-0 space-y-2">
          <LeaderList fromBlue entries={rows(bowlingLeaders, (p) => p.wickets_taken ?? 0, "Wickets")} />
        </TabsContent>

        <TabsContent value="fielding" className="mt-0 space-y-2">
          <LeaderList fromBlue entries={fieldingRows} />
          {fieldingStats.length === 0 && (
            <Card className="p-4 text-center">
              <p className="text-muted-foreground text-sm">No fielding stats available yet</p>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="mvp" className="mt-0 space-y-2">
          <LeaderList fromBlue entries={rows(mvpLeaders, calculateMVPScore, "Points")} />
        </TabsContent>
      </Tabs>

      <Button asChild size="lg" className="w-full font-semibold">
        <Link to="/stats">View full statistics</Link>
      </Button>
    </div>
  );
};
