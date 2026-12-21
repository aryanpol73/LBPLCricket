import { matchDayLabel, matchStartTime } from "@/season4/lib/matchSchedule";
import { useState, useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { timelineOrder } from "@/season4/lib/timeline";
import { Card } from "@/season4/components/ui/card";
import { MatchDetailDialog } from "@/season4/components/MatchDetailDialog";
import { battedFirst, TOTAL_MATCHES, getMatchTimelineClasses, getMatchPhase, getMatchTextColors } from "@/season4/lib/matchUtils";
import { supabase } from "@/season4/data/client";
import { useScoreUpdates } from "@/season4/data/useScoreUpdates";

interface Match {
  id: string;
  match_no: number | null;
  match_date: string;
  team_a_id: string;
  team_b_id: string;
  group_name: string | null;
  status: string | null;
  /** Season 4 only (s4_matches) */
  toss_text?: string | null;
}

interface Team {
  id: string;
  name: string;
}

export const MatchTimeline = () => {
  const [selectedMatch, setSelectedMatch] = useState<number | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [matches, setMatches] = useState<Match[]>([]);
  const [teams, setTeams] = useState<Record<string, string>>({});
  const [selectedTeamA, setSelectedTeamA] = useState<string>('TBD');
  const [selectedTeamB, setSelectedTeamB] = useState<string>('TBD');

  useEffect(() => {
    loadData();
  }, []);

  // Fixtures and scores refresh when a match changes (teams set, live score, result)
  useScoreUpdates(() => loadData());

  const loadData = async () => {
    // Load teams
    const { data: teamsData } = await supabase
      .from('teams')
      .select('id, name');
    
    if (teamsData) {
      const teamMap: Record<string, string> = {};
      teamsData.forEach((team: Team) => {
        teamMap[team.id] = team.name;
      });
      setTeams(teamMap);
    }

    // Load matches
    const { data: matchesData } = await supabase
      .from('matches')
      .select('id, match_no, match_date, team_a_id, team_b_id, group_name, status, toss_text')
      .order('match_no');
    
    if (matchesData) {
      setMatches(matchesData as unknown as Match[]);
    }
  };

  const getMatchData = (matchNo: number) => {
    const match = matches.find(m => m.match_no === matchNo);
    if (match) {
      const a = teams[match.team_a_id] || 'TBD';
      const b = teams[match.team_b_id] || 'TBD';
      // The team that batted first is shown on top
      const swap = battedFirst(match.toss_text, a, b) === 'b';
      return {
        teamA: swap ? b : a,
        teamB: swap ? a : b,
        group: match.group_name || '',
        matchDate: match.match_date,
        status: match.status || 'upcoming'
      };
    }
    return { teamA: 'TBD', teamB: 'TBD', group: '', matchDate: null, status: 'upcoming' };
  };

  // Finished matches are hidden and a live match sits on the far left
  const shown = timelineOrder(TOTAL_MATCHES, matches);
  const loaded = matches.length > 0;
  const rowRef = useRef<HTMLDivElement>(null);
  const first = shown[0];
  useEffect(() => {
    // When a match finishes or goes live, bring the row back to the start
    rowRef.current?.scrollTo({ left: 0, behavior: "smooth" });
  }, [first]);

  const handleMatchClick = (matchNo: number) => {
    const matchData = getMatchData(matchNo);
    setSelectedTeamA(matchData.teamA);
    setSelectedTeamB(matchData.teamB);
    setSelectedMatch(matchNo);
    setDialogOpen(true);
  };

  return (
    <section id="matchTimeline" className="container mx-auto px-4 py-8">
      <h2 className="text-3xl font-bold mb-6 text-center s4-heading">Match Timeline</h2>
      
      <div className="relative">
        {loaded && shown.length === 0 && (
          <p className="text-center text-lg text-s4-lilac">
            All matches are done.{" "}
            <Link to="/results" className="font-semibold text-white underline underline-offset-4">See match results</Link>
          </p>
        )}
        <div 
          ref={rowRef}
          className="flex gap-4 overflow-x-auto pb-4 snap-x snap-mandatory"
          style={{ 
            scrollbarWidth: 'thin',
            scrollbarColor: '#8A3FE0 #0D0B2A'
          }}
        >
          {shown.map((matchNo) => {
            const phase = getMatchPhase(matchNo);
            const colors = getMatchTextColors(matchNo);
            const matchData = getMatchData(matchNo);
            const time = `${matchDayLabel(matchData.matchDate)} · ${matchStartTime(matchData.matchDate)}`;
            
            return (
              <Card 
                key={matchNo}
                onClick={() => handleMatchClick(matchNo)}
                className={`flex-shrink-0 w-[280px] md:w-[300px] p-4 cursor-pointer transition-all duration-300 hover:scale-105 snap-start border-2 ${getMatchTimelineClasses(matchNo)}`}
              >
                {/* Status Badge */}
                <div className="flex items-center justify-between mb-3">
                  {matchData.status === 'live' ? (
                    <span className="flex items-center gap-1.5 rounded-full bg-s4-ruby px-2.5 py-1 text-xs font-extrabold tracking-wide text-white">
                      <span className="h-2 w-2 rounded-full bg-white motion-safe:animate-pulse" />
                      LIVE
                    </span>
                  ) : matchData.status === 'completed' ? (
                    <span className="rounded-full bg-[#3DDC97] px-2.5 py-1 text-xs font-extrabold text-[#0D0B2A]">Completed</span>
                  ) : (
                    <span className="rounded-full bg-s4-sky px-2.5 py-1 text-xs font-extrabold text-[#0D0B2A]">Upcoming</span>
                  )}
                  <span className={`text-xs ${colors.subtext}`}>{phase}</span>
                </div>
                
                {/* Match Info */}
                <div className="flex items-center justify-between mb-2">
                  <span className={`font-bold text-sm ${colors.text}`}>Match {matchNo}</span>
                  <span className={`text-xs ${colors.subtext}`}>{matchData.group ? `Group ${matchData.group} · ${time}` : time}</span>
                </div>
                
                {/* Team A */}
                <p className={`font-semibold text-sm truncate ${colors.text}`}>{matchData.teamA}</p>
                
                {/* VS Divider */}
                <div className="flex items-center gap-2 my-2">
                  <div className="flex-1 h-px bg-white/30"></div>
                  <span className={`font-bold text-xs ${matchNo === 33 ? "text-[#0D0B2A]" : "text-s4-lilac"}`}>VS</span>
                  <div className="flex-1 h-px bg-white/30"></div>
                </div>
                
                {/* Team B */}
                <p className={`font-semibold text-sm truncate ${colors.text}`}>{matchData.teamB}</p>
              </Card>
            );
          })}
        </div>
      </div>

      {/* Match Details Dialog */}
      <MatchDetailDialog
        matchNo={selectedMatch}
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        teamA={selectedTeamA}
        teamB={selectedTeamB}
      />

      {/* Custom scrollbar styles */}
      <style>{`
        #matchTimeline .overflow-x-auto::-webkit-scrollbar {
          height: 8px;
        }
        #matchTimeline .overflow-x-auto::-webkit-scrollbar-track {
          background: #0D0B2A;
          border-radius: 4px;
        }
        #matchTimeline .overflow-x-auto::-webkit-scrollbar-thumb {
          background: linear-gradient(90deg, #2D55FF, #8A3FE0, #E0234E);
          border-radius: 4px;
        }
        #matchTimeline .overflow-x-auto::-webkit-scrollbar-thumb:hover {
          background: #8A3FE0;
        }
      `}</style>
    </section>
  );
};