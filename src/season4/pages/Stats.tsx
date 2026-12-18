import { useEffect, useState } from "react";
import { Card } from "@/season4/components/ui/card";
import { Trophy, Target, Shield, Star, TrendingUp, Award, Search } from "lucide-react";
import { supabase } from "@/season4/data/client";
import { loadSeason4Fielding } from "@/season4/data/fielding";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/season4/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { PlayerProfileDialog } from "@/season4/components/PlayerProfileDialog";
import { SEASON } from "@/season4/config/season";
import { usePeopleProfiles } from "@/season4/data/profiles";
import { LeaderList, ListHeading, Podium, type LeaderEntry } from "@/season4/components/s4/StatsLeaderboard";
import { useScoreUpdates } from "@/season4/data/useScoreUpdates";

interface Player {
  id: string;
  name: string;
  role: string | null;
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

type StatType = 'batting' | 'bowling' | 'mvp';

const mvpScore = (p: Player) =>
  Math.round((p.runs_scored ?? 0) + (p.wickets_taken ?? 0) * 25 + (p.catches ?? 0) * 10 + (p.stumpings ?? 0) * 10);

const STAT_LABEL: Record<StatType, string> = { batting: 'Runs', bowling: 'Wickets', mvp: 'MVP points' };

const playerValue = (p: Player, t: StatType) =>
  t === 'batting' ? p.runs_scored ?? 0 : t === 'bowling' ? p.wickets_taken ?? 0 : mvpScore(p);

const playerDetail = (p: Player, t: StatType) => {
  const mat = `Mat ${p.matches_played ?? 0}`;
  if (t === 'batting') return `${mat} · Avg ${p.batting_average?.toFixed(1) ?? '0.0'} · SR ${p.strike_rate?.toFixed(1) ?? '0.0'}`;
  if (t === 'bowling') return `${mat} · Avg ${p.bowling_average?.toFixed(1) ?? '0.0'} · Econ ${p.economy_rate?.toFixed(2) ?? '0.00'}`;
  return `Runs ${p.runs_scored ?? 0} · Wkts ${p.wickets_taken ?? 0} · ${mat}`;
};

const playerPodiumDetail = (p: Player, t: StatType) => {
  if (t === 'batting') return `SR ${p.strike_rate?.toFixed(1) ?? '0.0'}`;
  if (t === 'bowling') return `Econ ${p.economy_rate?.toFixed(2) ?? '0.00'}`;
  return `${p.runs_scored ?? 0} R · ${p.wickets_taken ?? 0} W`;
};

/** Podium for the top 3, then the rest as glow rows. While searching, only the matching rows. */
const Leaderboard = ({ entries, searching, listTitle, unit }: { entries: LeaderEntry[]; searching: boolean; listTitle: string; unit: string }) => {
  if (searching) return <LeaderList entries={entries} fromBlue />;
  const rest = entries.slice(3);
  return (
    <>
      <Podium entries={entries.slice(0, 3)} />
      {rest.length > 0 && (
        <>
          <ListHeading left={listTitle} right={unit} />
          <LeaderList entries={rest} />
        </>
      )}
    </>
  );
};

const Stats = () => {
  const [battingLeaders, setBattingLeaders] = useState<Player[]>([]);
  const [bowlingLeaders, setBowlingLeaders] = useState<Player[]>([]);
  const [fieldingStats, setFieldingStats] = useState<FieldingStats[]>([]);
  const [mvpLeaders, setMvpLeaders] = useState<Player[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("batting");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedPlayer, setSelectedPlayer] = useState<any | null>(null);
  const [playerDialogOpen, setPlayerDialogOpen] = useState(false);
  const profiles = usePeopleProfiles().data;

  useEffect(() => {
    loadStats();
  }, []);

  // Refresh while a match is being scored, so the leaders change with the score
  useScoreUpdates(() => loadStats());

  const loadStats = async () => {
    try {
      // Fetch batting leaders
      const { data: battingData } = await supabase
        .from('players')
        .select(`
          id, name, role, runs_scored, batting_average, strike_rate,
          wickets_taken, bowling_average, economy_rate,
          catches, stumpings, matches_played,
          teams!inner(name)
        `)
        .gt('runs_scored', 0)
        .order('runs_scored', { ascending: false })
        .limit(50);

      // Fetch bowling leaders
      const { data: bowlingData } = await supabase
        .from('players')
        .select(`
          id, name, role, runs_scored, batting_average, strike_rate,
          wickets_taken, bowling_average, economy_rate,
          catches, stumpings, matches_played,
          teams!inner(name)
        `)
        .gt('wickets_taken', 0)
        .order('wickets_taken', { ascending: false })
        .limit(50);

      // Fetch all players for MVP calculation
      const { data: allPlayersData } = await supabase
        .from('players')
        .select(`
          id, name, role, runs_scored, batting_average, strike_rate,
          wickets_taken, bowling_average, economy_rate,
          catches, stumpings, matches_played,
          teams!inner(name)
        `);


      // Process data
      const mapPlayerData = (data: any[]): Player[] => {
        return (data || []).map(p => ({
          id: p.id,
          name: p.name,
          role: p.role,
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

      const batting = mapPlayerData(battingData || []);
      // Sort bowling: primary by wickets DESC, secondary by bowling_average ASC (lower is better)
      const bowling = mapPlayerData(bowlingData || []).sort((a, b) => {
        if ((b.wickets_taken ?? 0) !== (a.wickets_taken ?? 0)) {
          return (b.wickets_taken ?? 0) - (a.wickets_taken ?? 0);
        }
        // For same wickets, lower bowling average is better
        return (a.bowling_average ?? 999) - (b.bowling_average ?? 999);
      });
      
      // Parse fielding from scorecards
      // Season 4: fielding comes from the saved match stats, not from dismissal text
      const fielding = await loadSeason4Fielding();

      // Calculate MVP scores
      const mvp = mapPlayerData(allPlayersData || [])
        .map(p => ({
          ...p,
          mvpScore: 
            (p.runs_scored ?? 0) * 1 + 
            (p.wickets_taken ?? 0) * 25 + 
            (p.catches ?? 0) * 10 + 
            (p.stumpings ?? 0) * 10
        }))
        .filter(p => p.mvpScore > 0)
        .sort((a, b) => b.mvpScore - a.mvpScore)
        .slice(0, 50);

      setBattingLeaders(batting);
      setBowlingLeaders(bowling);
      setFieldingStats(fielding);
      setMvpLeaders(mvp);
    } catch (error) {
      console.error('Error loading stats:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      // Skeleton in the same layout as the loaded page, so nothing jumps when data arrives
      <div className="min-h-screen s4-page-glow" aria-busy="true">
        <div className="container mx-auto max-w-3xl px-4 py-6 md:py-8">
          <div className="flex items-center gap-3 mb-6 md:mb-8">
            <div className="p-2 rounded-lg bg-s4-violet/15 border border-secondary/30">
              <Trophy className="text-s4-sky" size={28} />
            </div>
            <div>
              <h1 className="text-2xl md:text-4xl font-bold text-white">Player Statistics</h1>
              <p className="text-sm text-muted-foreground">Loading statistics...</p>
            </div>
          </div>
          <Skeleton className="h-10 w-full rounded-md mb-6" />
          <Skeleton className="h-10 w-full rounded-full mb-6" />
          <div className="grid grid-cols-3 gap-2 md:gap-4 mb-6">
            <Skeleton className="h-44 rounded-lg" />
            <Skeleton className="h-48 rounded-lg" />
            <Skeleton className="h-44 rounded-lg" />
          </div>
          <div className="space-y-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-32 rounded-lg" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  const hasData = battingLeaders.length > 0 || bowlingLeaders.length > 0;

  const handlePlayerClick = async (player: Player) => {
    const { data } = await supabase
      .from('players')
      .select(`*, teams(name, logo_url)`)
      .eq('id', player.id)
      .maybeSingle();
    
    if (data) {
      setSelectedPlayer(data);
      setPlayerDialogOpen(true);
    }
  };

  const handleFieldingPlayerClick = async (playerName: string) => {
    const { data } = await supabase
      .from('players')
      .select(`*, teams(name, logo_url)`)
      .ilike('name', `%${playerName}%`)
      .maybeSingle();
    
    if (data) {
      setSelectedPlayer(data);
      setPlayerDialogOpen(true);
    }
  };

  // Filter functions for search
  const filterPlayers = (players: Player[]) => {
    if (!searchQuery.trim()) return players;
    return players.filter(p => 
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (p.team_name?.toLowerCase().includes(searchQuery.toLowerCase()))
    );
  };

  const filterFielding = (stats: FieldingStats[]) => {
    if (!searchQuery.trim()) return stats;
    return stats.filter(s => 
      s.name.toLowerCase().includes(searchQuery.toLowerCase())
    );
  };

  // Get original rank for a player even after filtering
  const getOriginalRank = (player: Player, allPlayers: Player[]) => {
    return allPlayers.findIndex(p => p.id === player.id) + 1;
  };

  const getOriginalFieldingRank = (name: string, allStats: FieldingStats[]) => {
    return allStats.findIndex(s => s.name === name) + 1;
  };

  const searching = !!searchQuery.trim();

  const photoByName = new Map<string, string>();
  profiles?.forEach((pr) => {
    if (pr.photo_url && pr.full_name) photoByName.set(pr.full_name.trim().toLowerCase(), pr.photo_url);
  });

  const playerEntries = (all: Player[], t: StatType): LeaderEntry[] =>
    (searching ? filterPlayers(all) : all).map((p) => ({
      key: p.id,
      rank: getOriginalRank(p, all),
      name: p.name,
      team: p.team_name ?? 'Unknown Team',
      value: playerValue(p, t),
      label: STAT_LABEL[t],
      detail: playerDetail(p, t),
      podiumDetail: playerPodiumDetail(p, t),
      photoUrl: profiles?.get(p.id)?.photo_url ?? photoByName.get(p.name.trim().toLowerCase()),
      onClick: () => handlePlayerClick(p),
    }));

  const fieldingEntries: LeaderEntry[] = (searching ? filterFielding(fieldingStats) : fieldingStats).map((f) => ({
    key: f.name,
    rank: getOriginalFieldingRank(f.name, fieldingStats),
    name: f.name,
    team: 'Fielder',
    value: f.total,
    label: 'Dismissals',
    detail: `Catches ${f.catches} · Stumpings ${f.stumpings} · Run outs ${f.runOuts}`,
    podiumDetail: `${f.catches} ct`,
    photoUrl: photoByName.get(f.name.trim().toLowerCase()),
    onClick: () => handleFieldingPlayerClick(f.name),
  }));

  return (
    <div className="min-h-screen s4-page-glow">
      <div className="container mx-auto max-w-3xl px-4 py-6 md:py-8">
        {/* Header */}
        <div className="flex items-center gap-3 mb-6 md:mb-8">
          <div className="p-2 rounded-lg bg-s4-violet/15 border border-secondary/30">
            <Trophy className="text-s4-sky" size={28} />
          </div>
          <div>
            <h1 className="text-2xl md:text-4xl font-bold text-white">Player Statistics</h1>
            <p className="text-sm text-muted-foreground">LBPL {SEASON.label} Leaderboard</p>
          </div>
        </div>

        {/* Search Bar */}
        <div className="relative mb-6">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground w-5 h-5" />
          <Input
            placeholder="Search players..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10 bg-s4-card border-secondary/20 text-white placeholder:text-muted-foreground focus:border-secondary/50"
          />
        </div>

        {!hasData ? (
          <Card className="p-8 text-center">
            <Trophy className="mx-auto mb-4 text-s4-sky" size={48} />
            <p className="text-muted-foreground text-lg">Statistics will be available once the tournament starts</p>
          </Card>
        ) : (
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="w-full grid grid-cols-4 bg-s4-card border border-secondary/20 mb-6">
              <TabsTrigger 
                value="batting" 
                className="flex gap-1.5 items-center"
              >
                <TrendingUp className="w-4 h-4" />
                <span className="hidden sm:inline">Batting</span>
                <span className="sm:hidden">BAT</span>
              </TabsTrigger>
              <TabsTrigger 
                value="bowling"
                className="flex gap-1.5 items-center"
              >
                <Target className="w-4 h-4" />
                <span className="hidden sm:inline">Bowling</span>
                <span className="sm:hidden">BOWL</span>
              </TabsTrigger>
              <TabsTrigger 
                value="fielding"
                className="flex gap-1.5 items-center"
              >
                <Shield className="w-4 h-4" />
                <span className="hidden sm:inline">Fielding</span>
                <span className="sm:hidden">FIELD</span>
              </TabsTrigger>
              <TabsTrigger 
                value="mvp"
                className="flex gap-1.5 items-center"
              >
                <Star className="w-4 h-4" />
                <span className="hidden sm:inline">MVP</span>
                <span className="sm:hidden">MVP</span>
              </TabsTrigger>
            </TabsList>

            {/* Batting Tab */}
            <TabsContent value="batting" className="mt-0">
              <Leaderboard entries={playerEntries(battingLeaders, "batting")} searching={searching} listTitle="Other batters" unit="Runs" />
              {filterPlayers(battingLeaders).length === 0 && searchQuery && (
                <Card className="p-6 text-center">
                  <p className="text-muted-foreground">No players found matching "{searchQuery}"</p>
                </Card>
              )}
              {battingLeaders.length === 0 && !searchQuery && (
                <Card className="p-6 text-center">
                  <p className="text-muted-foreground">No batting stats available yet</p>
                </Card>
              )}
            </TabsContent>

            {/* Bowling Tab */}
            <TabsContent value="bowling" className="mt-0">
              <Leaderboard entries={playerEntries(bowlingLeaders, "bowling")} searching={searching} listTitle="Other bowlers" unit="Wickets" />
              {filterPlayers(bowlingLeaders).length === 0 && searchQuery && (
                <Card className="p-6 text-center">
                  <p className="text-muted-foreground">No players found matching "{searchQuery}"</p>
                </Card>
              )}
              {bowlingLeaders.length === 0 && !searchQuery && (
                <Card className="p-6 text-center">
                  <p className="text-muted-foreground">No bowling stats available yet</p>
                </Card>
              )}
            </TabsContent>

            {/* Fielding Tab */}
            <TabsContent value="fielding" className="mt-0">
              <Leaderboard entries={fieldingEntries} searching={searching} listTitle="Other fielders" unit="Dismissals" />
              {filterFielding(fieldingStats).length === 0 && searchQuery && (
                <Card className="p-6 text-center">
                  <p className="text-muted-foreground">No players found matching "{searchQuery}"</p>
                </Card>
              )}
              {fieldingStats.length === 0 && !searchQuery && (
                <Card className="p-6 text-center">
                  <p className="text-muted-foreground">No fielding stats available yet</p>
                </Card>
              )}
            </TabsContent>

            {/* MVP Tab */}
            <TabsContent value="mvp" className="mt-0">
              <div className="mb-4 p-3 bg-s4-violet/15 border border-secondary/30 rounded-lg">
                <div className="flex items-center gap-2 text-sm text-s4-lilac">
                  <Award className="w-4 h-4" />
                  <span className="font-medium">MVP Score Calculation:</span>
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  1 point per run + 25 points per wicket + 10 points per catch/stumping
                </p>
              </div>
              <Leaderboard entries={playerEntries(mvpLeaders, "mvp")} searching={searching} listTitle="Other players" unit="Points" />
              {filterPlayers(mvpLeaders).length === 0 && searchQuery && (
                <Card className="p-6 text-center">
                  <p className="text-muted-foreground">No players found matching "{searchQuery}"</p>
                </Card>
              )}
              {mvpLeaders.length === 0 && !searchQuery && (
                <Card className="p-6 text-center">
                  <p className="text-muted-foreground">No MVP stats available yet</p>
                </Card>
              )}
            </TabsContent>
          </Tabs>
        )}
      </div>

      <PlayerProfileDialog
        player={selectedPlayer}
        open={playerDialogOpen}
        onOpenChange={setPlayerDialogOpen}
      />
    </div>
  );
};

export default Stats;
