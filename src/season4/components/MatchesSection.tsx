import { groupMatchesByDay, matchDayLabel, matchStartTime } from "@/season4/lib/matchSchedule";
import { useState, useEffect } from "react";
import { Button } from "@/season4/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/season4/components/ui/tabs";
import { Link } from "react-router-dom";
import { MatchDetailDialog } from "@/season4/components/MatchDetailDialog";
import { getMatchPhase, getMatchStyle, getMatchTextColors } from "@/season4/lib/matchUtils";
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
}

interface Team {
  id: string;
  name: string;
}

interface MatchCardProps {
  matchNo: number;
  matchDate?: string | null;
  teamA?: string;
  teamB?: string;
  group?: string;
  onClick?: () => void;
}

const MatchCard = ({ matchNo, matchDate, teamA = "TBD", teamB = "TBD", group, onClick }: MatchCardProps) => {
  const phase = getMatchPhase(matchNo);
  const time = `${matchDayLabel(matchDate)} · ${matchStartTime(matchDate)}`;
  const style = getMatchStyle(matchNo);
  const colors = getMatchTextColors(matchNo);

  return (
    <div 
      className="rounded-xl p-5 transition-all duration-300 hover:scale-[1.02] hover:shadow-xl cursor-pointer"
      style={style}
      onClick={onClick}
    >
      <div className="flex justify-between items-start">
        <div className="flex-1">
          <h3 className={`font-bold text-lg ${colors.text}`}>{teamA}</h3>
          <h3 className={`font-bold text-lg ${colors.text}`}>{teamB}</h3>
          <p className={`text-sm mt-1 ${colors.subtext}`}>{phase} {group ? `• Group ${group}` : ''}</p>
        </div>
        <div className="text-right">
          <p className={`font-bold text-lg ${colors.text}`}>Match {matchNo}</p>
          <p className={`text-sm ${colors.subtext}`}>{time}</p>
        </div>
      </div>
    </div>
  );
};

interface MatchesSectionProps {
  limit?: number;
}

export const MatchesSection = ({ limit }: MatchesSectionProps) => {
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
      .select('id, match_no, match_date, team_a_id, team_b_id, group_name, status')
      .order('match_no');
    
    if (matchesData) {
      setMatches(matchesData);
    }
  };

  const getMatchData = (matchNo: number) => {
    const match = matches.find(m => m.match_no === matchNo);
    if (match) {
      return {
        teamA: teams[match.team_a_id] || 'TBD',
        teamB: teams[match.team_b_id] || 'TBD',
        group: match.group_name || '',
        matchDate: match.match_date
      };
    }
    return { teamA: 'TBD', teamB: 'TBD', group: '', matchDate: null };
  };

  const days = groupMatchesByDay(matches);
  const hasMoreMatches = limit && days.some(d => d.matches.length > limit);

  const handleMatchClick = (matchNo: number) => {
    const matchData = getMatchData(matchNo);
    setSelectedTeamA(matchData.teamA);
    setSelectedTeamB(matchData.teamB);
    setSelectedMatch(matchNo);
    setDialogOpen(true);
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <h2 className="text-4xl md:text-5xl font-bold s4-heading mb-8 text-center">Match Fixtures</h2>

      <Tabs key={days.map(d => d.key).join(",")} defaultValue={days[0]?.key} className="w-full">
        <TabsList className="grid w-full max-w-md mx-auto grid-cols-2 mb-8">
          {days.map((day, index) => <TabsTrigger key={day.key} value={day.key}>Day {index + 1} Fixtures</TabsTrigger>)}
        </TabsList>
        {days.map(day => (
          <TabsContent key={day.key} value={day.key}>
            <div className="space-y-4 max-w-4xl mx-auto">
              {(limit ? day.matches.slice(0, limit) : day.matches).map(match => {
                const matchData = getMatchData(match.match_no);
                return <MatchCard key={match.id} matchNo={match.match_no} matchDate={match.match_date} teamA={matchData.teamA} teamB={matchData.teamB} group={matchData.group} onClick={() => handleMatchClick(match.match_no)} />;
              })}
            </div>
          </TabsContent>
        ))}
      </Tabs>

      <div className="text-center mt-8">
        <Button asChild size="lg" className="font-semibold">
          <Link to="/matches">{hasMoreMatches ? "View More" : "View All Matches"}</Link>
        </Button>
      </div>

      {/* Match Detail Dialog */}
      <MatchDetailDialog
        matchNo={selectedMatch}
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        teamA={selectedTeamA}
        teamB={selectedTeamB}
      />
    </div>
  );
};