import { Navigation } from "@/season4/components/Navigation";
import { SponsorsSection } from "@/season4/components/SponsorsSection";
import { GallerySection } from "@/season4/components/GallerySection";
import { AnimatedBackground } from "@/season4/components/AnimatedBackground";
import { LiveTicker } from "@/season4/components/LiveTicker";
import { MatchAlertsCard } from "@/season4/components/s4/MatchAlerts";
import { CommunitySection } from "@/season4/components/CommunitySection";
import { FEATURES } from "@/season4/config/features";
import { MatchTimeline } from "@/season4/components/MatchTimeline";
import { MatchesSection } from "@/season4/components/MatchesSection";
import { MatchResultsTable } from "@/season4/components/MatchResultsTable";
import { StatsPreview } from "@/season4/components/StatsPreview";
import { useEffect, useState } from "react";
import { useLocation, Link } from "react-router-dom";
import { supabase } from "@/season4/data/client";
import { Card } from "@/season4/components/ui/card";
import { Button } from "@/season4/components/ui/button";
import { Trophy, Users, Calendar, Crown } from "lucide-react";
import { useCountUp } from "@/hooks/useCountUp";
import { TeamDetailDialog } from "@/season4/components/TeamDetailDialog";
import { SEASON } from "@/season4/config/season";
import { SeasonPicker } from "@/season4/components/s4/SeasonSwitch";

interface PointsTableEntry {
  id: string;
  team_id: string;
  team_name: string | null;
  group_name: string | null;
  matches_played: number | null;
  wins: number | null;
  losses: number | null;
  net_run_rate: number | null;
  points: number | null;
}

const Index = () => {
  const location = useLocation();
  const [liveMatch, setLiveMatch] = useState<any>(null);
  const [stats, setStats] = useState<any[]>([]);
  const [teams, setTeams] = useState<any[]>([]);
  const [selectedTeam, setSelectedTeam] = useState<any>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [showAllTeams, setShowAllTeams] = useState(false);
  const [cricherosStatsUrl, setCricherosStatsUrl] = useState<string>('');
  const [groupATeams, setGroupATeams] = useState<PointsTableEntry[]>([]);
  const [groupBTeams, setGroupBTeams] = useState<PointsTableEntry[]>([]);
  const {
    count: teamsCount,
    startCounting: startTeamsCount
  } = useCountUp(0, 500);
  const {
    count: matchesCount,
    startCounting: startMatchesCount
  } = useCountUp(0, 500);
  const {
    count: seasonCount,
    startCounting: startSeasonCount
  } = useCountUp(0, 500);
  useEffect(() => {
    loadLiveMatch();
    loadStats();
    loadTeams();
    loadCricherosUrl();
    loadPointsTablePreview();
  }, []);

  const loadPointsTablePreview = async () => {
    const { data } = await supabase
      .from('points_table')
      .select('*')
      .eq('round', 1)
      .in('group_name', ['A', 'B'])
      .order('wins', { ascending: false })
      .order('net_run_rate', { ascending: false });
    
    if (data) {
      const sortTeams = (teams: PointsTableEntry[]) => 
        [...teams].sort((a, b) => {
          const winsDiff = (b.wins ?? 0) - (a.wins ?? 0);
          if (winsDiff !== 0) return winsDiff;
          return (b.net_run_rate ?? 0) - (a.net_run_rate ?? 0);
        }).slice(0, 3); // Limit to 3 teams per group
      setGroupATeams(sortTeams(data.filter(t => t.group_name === 'A')));
      setGroupBTeams(sortTeams(data.filter(t => t.group_name === 'B')));
    }
  };

  // Handle hash navigation from other pages
  useEffect(() => {
    if (location.hash) {
      const targetId = location.hash.replace("#", "");
      setTimeout(() => {
        const element = document.getElementById(targetId);
        if (element) {
          const navHeight = 64;
          const elementPosition = element.getBoundingClientRect().top + window.scrollY;
          window.scrollTo({
            top: elementPosition - navHeight,
            behavior: "smooth"
          });
        }
      }, 100);
    }
  }, [location.hash]);

  useEffect(() => {
    if (stats.length > 0) {
      const teamsStat = stats.find(s => s.stat_key === 'teams_count');
      const matchesStat = stats.find(s => s.stat_key === 'matches_count');
      const seasonStat = stats.find(s => s.stat_key === 'season_year');
      if (teamsStat) startTeamsCount(teamsStat.stat_value);
      if (matchesStat) startMatchesCount(matchesStat.stat_value);
      if (seasonStat) startSeasonCount(seasonStat.stat_value);
    }
  }, [stats]);

  const loadLiveMatch = async () => {
    const { data: live } = await supabase.from('matches').select(`
        *,
        team_a:teams!matches_team_a_id_fkey(*),
        team_b:teams!matches_team_b_id_fkey(*)
      `).eq('status', 'live').order('match_date', { ascending: true }).limit(1).maybeSingle();
    setLiveMatch(live);
  };

  const loadStats = async () => {
    const { data } = await supabase.from('site_stats').select('*').order('display_order');
    setStats(data || []);
  };

  const loadTeams = async () => {
    const { data } = await supabase.from('teams').select(`
        *,
        players(*)
      `).order('name');
    setTeams(data || []);
  };

  const loadCricherosUrl = async () => {
    const { data } = await supabase
      .from('tournament_settings')
      .select('setting_value')
      .eq('setting_key', 'cricheroes_stats_url')
      .maybeSingle();
    
    if (data?.setting_value) {
      setCricherosStatsUrl(data.setting_value);
    }
  };
  const handleTeamClick = (team: any) => {
    setSelectedTeam(team);
    setDialogOpen(true);
  };

  // Check if we're in TV route (nested under /tv)
  const isTVRoute = location.pathname.startsWith('/tv');

  return <div className={`min-h-screen s4-home-bg relative ${isTVRoute ? '' : 'pt-16'}`}>
      <AnimatedBackground />
      
      {/* Navigation - Hidden in TV mode */}
      {!isTVRoute && <Navigation />}
      
      {/* Live Ticker Banner */}
      <LiveTicker />

      {/* One-time "Get match alerts" card */}
      <MatchAlertsCard />

      {/* Hero Section */}
      <section id="home" className="relative z-10 s4-aurora py-12 px-4 overflow-hidden [mask-image:linear-gradient(to_bottom,black_70%,transparent)]">
        <div className="container mx-auto text-center">
          <h1 className="text-3xl sm:text-4xl md:text-7xl font-extrabold tracking-tight text-white mb-4 animate-fade-in-down drop-shadow-[0_2px_20px_rgba(13,11,42,0.6)]">LBPL {SEASON.label.toUpperCase()}</h1>
          <p className="text-xl md:text-2xl text-s4-lilac font-medium mb-6 animate-fade-in-up" style={{
          animationDelay: '0.2s',
          animationFillMode: 'both'
        }}>
            18 Teams • One Champion
          </p>
          
          <div className="animate-scale-in" style={{
          animationDelay: '0.4s',
          animationFillMode: 'both'
        }}>
            <Button asChild variant="live" size="lg" className="relative z-10 rounded-full font-bold px-8 py-4 transition-all duration-300 hover:scale-110 animate-pulse-glow">
              <a href={liveMatch?.youtube_stream_url || "https://youtube.com/@lbplpune?si=E8nUBG4pxPBuFup2"} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2">
                <span className="relative flex h-2.5 w-2.5" aria-hidden="true"><span className="absolute inline-flex h-full w-full rounded-full bg-white opacity-75 animate-ping" /><span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-white" /></span>
                <span>Click Here To Watch Live</span>
              </a>
            </Button>
          </div>
        </div>
      </section>

      {/* League Stats Section */}
      <section id="league-stats" className="reveal-scale container mx-auto px-4 py-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Link to="/teams">
            <Card className="p-6 shadow-card hover:shadow-glow hover:-translate-y-2 transition-all duration-300 cursor-pointer">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-primary/20 rounded-lg">
                  <Users className="text-s4-sky" size={28} />
                </div>
                <div>
                  <p className="font-score text-3xl font-bold text-white">{teamsCount}</p>
                  <p className="text-sm text-muted-foreground">Teams</p>
                </div>
              </div>
            </Card>
          </Link>

          <Link to="/matches">
            <Card className="p-6 shadow-card hover:shadow-glow hover:-translate-y-2 transition-all duration-300 cursor-pointer">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-s4-gold/10 rounded-lg">
                  <Trophy className="text-s4-gold" size={28} />
                </div>
                <div>
                  <p className="font-score text-3xl font-bold text-white">{matchesCount}</p>
                  <p className="text-sm text-muted-foreground">Matches</p>
                </div>
              </div>
            </Card>
          </Link>

          <SeasonPicker>
            <button type="button" className="text-left rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white" aria-label={`Season ${SEASON.year}. Tap to change season`}>
              <Card className="p-6 shadow-card hover:shadow-glow hover:-translate-y-2 transition-all duration-300 cursor-pointer">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-s4-violet/20 rounded-lg">
                    <Calendar className="text-s4-lilac" size={28} />
                  </div>
                  <div className="flex-1">
                    <p className="font-score text-3xl font-bold text-white">{SEASON.year}</p>
                    <p className="text-sm text-muted-foreground">{SEASON.label}</p>
                  </div>
                  <span className="shrink-0 rounded-full bg-[linear-gradient(110deg,#2D55FF,#8A3FE0,#E0234E)] px-4 py-2.5 text-[15px] font-bold text-white shadow-[0_6px_18px_-8px_rgba(224,35,78,0.9)]">
                    Change ▾
                  </span>
                </div>
              </Card>
            </button>
          </SeasonPicker>
        </div>
      </section>

      {/* Match Timeline Section */}
      <MatchTimeline />

      {/* Points Table Section - Preview */}
      <section id="pointsTable" className="reveal-right container mx-auto px-4 py-8">
        <div className="flex items-center gap-3 mb-8">
          <Trophy className="text-s4-gold" size={32} />
          <h2 className="text-4xl font-bold s4-heading">Points Table - {SEASON.label}</h2>
        </div>

        {/* Preview of Points Table */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
          {/* Group A Preview */}
          <Card className="overflow-hidden">
            <div className="bg-gradient-to-r from-s4-royal to-s4-violet px-4 py-3">
              <h3 className="text-lg font-bold text-white">Group A</h3>
            </div>
            <div className="grid grid-cols-8 gap-1 px-4 py-2 text-xs text-muted-foreground border-b border-border">
              <div>Rank</div>
              <div className="col-span-2">Team</div>
              <div className="text-center">P</div>
              <div className="text-center">W</div>
              <div className="text-center">L</div>
              <div className="text-center">NRR</div>
              <div className="text-center">Pts</div>
            </div>
            {groupATeams.map((team, index) => (
              <div key={team.id} className="grid grid-cols-8 gap-1 px-4 py-3 text-sm border-b border-border/60 last:border-b-0 transition-colors hover:bg-s4-raised/60">
                <div className={`font-score font-semibold ${index === 0 ? "text-s4-gold" : "text-white"}`}>{index + 1}</div>
                <div className="col-span-2 text-white font-medium truncate">{team.team_name || 'TBD'}</div>
                <div className="text-center text-white">{team.matches_played ?? 0}</div>
                <div className="text-center text-s4-mint font-semibold">{team.wins ?? 0}</div>
                <div className="text-center text-s4-coral font-semibold">{team.losses ?? 0}</div>
                <div className="text-center text-white">{(team.net_run_rate ?? 0).toFixed(2)}</div>
                <div className="text-center">
                  <span className="inline-flex items-center justify-center font-score w-7 h-7 bg-primary text-white text-xs font-bold rounded-full">{team.points ?? 0}</span>
                </div>
              </div>
            ))}
          </Card>

          {/* Group B Preview */}
          <Card className="overflow-hidden">
            <div className="bg-gradient-to-r from-s4-royal to-s4-violet px-4 py-3">
              <h3 className="text-lg font-bold text-white">Group B</h3>
            </div>
            <div className="grid grid-cols-8 gap-1 px-4 py-2 text-xs text-muted-foreground border-b border-border">
              <div>Rank</div>
              <div className="col-span-2">Team</div>
              <div className="text-center">P</div>
              <div className="text-center">W</div>
              <div className="text-center">L</div>
              <div className="text-center">NRR</div>
              <div className="text-center">Pts</div>
            </div>
            {groupBTeams.map((team, index) => (
              <div key={team.id} className="grid grid-cols-8 gap-1 px-4 py-3 text-sm border-b border-border/60 last:border-b-0 transition-colors hover:bg-s4-raised/60">
                <div className={`font-score font-semibold ${index === 0 ? "text-s4-gold" : "text-white"}`}>{index + 1}</div>
                <div className="col-span-2 text-white font-medium truncate">{team.team_name || 'TBD'}</div>
                <div className="text-center text-white">{team.matches_played ?? 0}</div>
                <div className="text-center text-s4-mint font-semibold">{team.wins ?? 0}</div>
                <div className="text-center text-s4-coral font-semibold">{team.losses ?? 0}</div>
                <div className="text-center text-white">{(team.net_run_rate ?? 0).toFixed(2)}</div>
                <div className="text-center">
                  <span className="inline-flex items-center justify-center font-score w-7 h-7 bg-primary text-white text-xs font-bold rounded-full">{team.points ?? 0}</span>
                </div>
              </div>
            ))}
          </Card>
        </div>
        
        <div className="text-center">
          <Button asChild size="lg" className="font-semibold">
            <Link to="/points-table">View Full Points Table</Link>
          </Button>
        </div>
      </section>

      {/* Results Section */}
      <section id="results" className="reveal-blur container mx-auto px-4 py-8">
        <div className="flex items-center justify-center gap-3 mb-8">
          <Trophy className="text-s4-gold" size={40} strokeWidth={2.5} />
          <h2 className="text-5xl font-bold s4-heading">
            Match Results
          </h2>
          <Crown className="text-s4-gold" size={40} strokeWidth={2.5} />
        </div>

        <div className="relative s4-card rounded-3xl p-8 shadow-premium">
          <div className="absolute inset-0 rounded-3xl bg-gradient-to-br from-s4-royal/10 via-transparent to-s4-ruby/5 pointer-events-none" />

          <div className="relative">
            <MatchResultsTable limit={3} />
          </div>

          <div className="text-center mt-4">
            <Button asChild size="lg" className="font-semibold">
              <Link to="/results">View Results</Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Player Stats Section */}
      <section id="playerStats" className="reveal-rotate container mx-auto px-4 py-8">
        <div className="flex items-center gap-3 mb-8">
          <div className="p-2 rounded-lg bg-s4-violet/15 border border-secondary/30">
            <Trophy className="text-s4-gold" size={32} />
          </div>
          <h2 className="text-4xl font-bold s4-heading">Player Statistics</h2>
        </div>

        <StatsPreview />
      </section>

      {/* Matches Section */}
      <section id="matches" className="reveal-scale">
        <MatchesSection limit={3} />
      </section>

      {/* Teams Section */}
      <section id="teams" className="container mx-auto px-4 py-8">
        <div className="flex items-center gap-3 mb-8">
          <Users className="text-s4-lilac" size={32} />
          <h2 className="text-4xl font-bold s4-heading">All Teams</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {(showAllTeams ? teams : teams.slice(0, 3)).map(team => <Card key={team.id} className="p-6 shadow-card hover:shadow-glow transition-all duration-300 hover:-translate-y-2 hover:scale-[1.02] cursor-pointer" onClick={() => handleTeamClick(team)}>
              <div className="flex items-start gap-4 mb-4">
                {team.logo_url && <div className="w-16 h-16 flex items-center justify-center flex-shrink-0 transition-transform duration-300 hover:scale-110 hover:rotate-6 overflow-hidden rounded-full border-2 border-secondary/40">
                    <img src={team.logo_url} alt={team.name} width={64} height={64} loading="lazy" decoding="async" className="w-full h-full object-cover" />
                  </div>}
                <div className="flex-1">
                  <h3 className="text-xl font-bold text-white mb-1">
                    {team.name}
                  </h3>
                  {team.home_city && <p className="text-base text-s4-sky">
                      📍 {team.home_city}
                    </p>}
                </div>
              </div>

              {team.fun_fact && <div className="mb-4 p-3 bg-s4-violet/15 rounded-lg transition-all duration-300 hover:bg-s4-violet/25">
                  <p className="text-sm text-foreground italic">
                    💡 {team.fun_fact}
                  </p>
                </div>}

              <div className="mt-4 pt-4 border-t border-border/50">
                <p className="text-[15px] font-semibold text-s4-lilac text-center">
                  Tap to view team & squad
                </p>
              </div>
            </Card>)}
        </div>

        {teams.length > 3 && !showAllTeams && <div className="text-center mt-8">
            <Button asChild size="lg" className="font-semibold">
              <Link to="/teams">View All Teams</Link>
            </Button>
          </div>}
        {showAllTeams && <div className="text-center mt-8">
            <button onClick={() => setShowAllTeams(false)} className="s4-btn px-8 py-3 font-semibold rounded-lg transition-all duration-300 hover:shadow-glow">
              View Less
            </button>
          </div>}
      </section>

      {/* Community Section */}
      {FEATURES.community && (
        <section id="community">
          <CommunitySection />
        </section>
      )}

      {/* Sponsors Section */}
      <section id="sponsors">
        <SponsorsSection />
      </section>

      {/* Gallery Section */}
      <section id="gallery">
        <GallerySection />
      </section>

      <TeamDetailDialog team={selectedTeam} open={dialogOpen} onOpenChange={setDialogOpen} />
    </div>;
};
export default Index;
