import { useState, useEffect } from "react";
import { Card } from "@/season4/components/ui/card";
import { Button } from "@/season4/components/ui/button";
import { supabase } from "@/season4/data/client";
import { toast } from "sonner";
import { TrendingUp } from "lucide-react";

interface MatchPredictionPollProps {
  matchId: string;
  teamAId: string;
  teamBId: string;
  teamAName: string;
  teamBName: string;
}

export const MatchPredictionPoll = ({ 
  matchId, 
  teamAId, 
  teamBId, 
  teamAName, 
  teamBName 
}: MatchPredictionPollProps) => {
  const [voted, setVoted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState({ teamA: 0, teamB: 0 });

  useEffect(() => {
    loadResults();
    checkIfVoted();
    
    // Set up real-time subscription for prediction updates
    const channel = supabase
      .channel('match-predictions')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'match_predictions',
          filter: `match_id=eq.${matchId}`
        },
        () => {
          loadResults();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [matchId]);

  const getUserIdentifier = () => {
    let identifier = localStorage.getItem('user_identifier');
    if (!identifier) {
      identifier = `user_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      localStorage.setItem('user_identifier', identifier);
    }
    return identifier;
  };

  const checkIfVoted = () => {
    // Track votes locally for UX (database constraint prevents actual duplicates)
    const votedMatches = JSON.parse(localStorage.getItem('voted_predictions') || '{}');
    if (votedMatches[matchId]) setVoted(true);
  };

  const markAsVoted = () => {
    const votedMatches = JSON.parse(localStorage.getItem('voted_predictions') || '{}');
    votedMatches[matchId] = true;
    localStorage.setItem('voted_predictions', JSON.stringify(votedMatches));
  };

  const loadResults = async () => {
    // Use secure RPC function that returns only aggregated counts
    const { data, error } = await supabase
      .rpc('get_match_prediction_counts', { p_match_id: matchId });

    if (data && !error) {
      const teamAVotes = data.find((p: any) => p.team_id === teamAId)?.prediction_count || 0;
      const teamBVotes = data.find((p: any) => p.team_id === teamBId)?.prediction_count || 0;
      setResults({ teamA: Number(teamAVotes), teamB: Number(teamBVotes) });
    }
  };

  const vote = async (teamId: string) => {
    if (voted) {
      toast.error("You've already voted!");
      return;
    }

    setLoading(true);
    const identifier = getUserIdentifier();

    const { error } = await supabase
      .from('match_predictions')
      .insert({ match_id: matchId, team_id: teamId, user_identifier: identifier });

    if (error) {
      if (error.code === '23505') {
        // Duplicate entry - user already voted
        toast.error("You've already voted!");
        markAsVoted();
        setVoted(true);
      } else {
        toast.error("Failed to submit vote");
      }
    } else {
      toast.success("Vote submitted!");
      markAsVoted();
      setVoted(true);
      loadResults();
    }
    setLoading(false);
  };

  const total = results.teamA + results.teamB;
  const teamAPercent = total > 0 ? Math.round((results.teamA / total) * 100) : 0;
  const teamBPercent = total > 0 ? Math.round((results.teamB / total) * 100) : 0;

  return (
    <Card className="p-4 shadow-card">
      <div className="flex items-center gap-2 mb-3">
        <TrendingUp className="text-s4-gold" size={20} />
        <h3 className="font-bold text-foreground text-base">Who will win?</h3>
      </div>

      <div className="space-y-2">
        <button
          onClick={() => vote(teamAId)}
          disabled={voted || loading}
          className="w-full relative overflow-hidden rounded-lg border border-border/50 bg-s4-raised/60 hover:bg-s4-raised transition-all duration-300 disabled:opacity-70 disabled:cursor-not-allowed p-3"
        >
          <div 
            className="absolute inset-0 bg-gradient-to-r from-s4-royal to-s4-violet transition-all duration-500"
            style={{ width: `${teamAPercent}%` }}
          />
          <div className="relative flex items-center justify-between text-white font-semibold text-sm">
            <span className="truncate mr-2">{teamAName}</span>
            <span>({teamAPercent}%)</span>
          </div>
        </button>

        <button
          onClick={() => vote(teamBId)}
          disabled={voted || loading}
          className="w-full relative overflow-hidden rounded-lg border border-border/50 bg-s4-raised/60 hover:bg-s4-raised transition-all duration-300 disabled:opacity-70 disabled:cursor-not-allowed p-3"
        >
          <div 
            className="absolute inset-0 bg-[#4A5170] transition-all duration-500"
            style={{ width: `${teamBPercent}%` }}
          />
          <div className="relative flex items-center justify-between text-white font-semibold text-sm">
            <span className="truncate mr-2">{teamBName}</span>
            <span>({teamBPercent}%)</span>
          </div>
        </button>
      </div>

      <p className="text-xs text-muted-foreground mt-3 text-center">
        Total votes: {total}
      </p>
    </Card>
  );
};
