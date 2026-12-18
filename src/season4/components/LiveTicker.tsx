import { useEffect, useState } from 'react';
import { supabase } from '@/season4/data/client';
import { ACTIVE_YEAR, SEASON } from "@/season4/config/season";
import { useScoreUpdates } from "@/season4/data/useScoreUpdates";
export const LiveTicker = () => {
  const [tickerMessage, setTickerMessage] = useState<string>('');
  useEffect(() => {
    loadLiveMatch();

    // Fallback refresh every 30 seconds, on top of the live updates below
    const interval = setInterval(loadLiveMatch, 30000);
    return () => clearInterval(interval);
  }, []);

  // Update the ticker as soon as a match's score changes
  useScoreUpdates(() => loadLiveMatch(), 1000);
  const loadLiveMatch = async () => {
    const {
      data: liveMatch
    } = await supabase.from('matches').select(`
        *,
        team_a:teams!matches_team_a_id_fkey(name),
        team_b:teams!matches_team_b_id_fkey(name)
      `).eq('status', 'live').order('match_date', {
      ascending: true
    }).limit(1).maybeSingle();
    if (liveMatch) {
      setTickerMessage(`🔴 LIVE NOW: ${liveMatch.team_a?.name} vs ${liveMatch.team_b?.name} • ${liveMatch.venue || 'LBPL Stadium'}`);
    } else {
      setTickerMessage(ACTIVE_YEAR === 2026 ? `🏆 LBPL ${SEASON.label} archive — ${SEASON.city}, ${SEASON.datesLabel}` : `🏆 Welcome to LBPL ${SEASON.label} — ${SEASON.city}, ${SEASON.datesLabel}. Fixtures coming soon!`);
    }
  };
  // Keep the bar's height reserved while loading so the page doesn't jump
  if (!tickerMessage) {
    return <div className="h-[38px] bg-gradient-to-r from-s4-ruby via-[#B8205A] to-s4-ruby border-y border-white/10" aria-hidden="true" />;
  }
  return <div className="bg-gradient-to-r from-s4-ruby via-[#B8205A] to-s4-ruby border-y border-white/10 overflow-hidden contain-paint">
      <div className="animate-scroll-left whitespace-nowrap py-2 gpu-accelerated">
        <span className="inline-block px-8 text-sm font-semibold text-white">
          {tickerMessage}
        </span>
        <span className="inline-block px-8 text-sm font-semibold text-white">
          {tickerMessage}
        </span>
        <span className="inline-block px-8 text-sm font-semibold text-white">
          {tickerMessage}
        </span>
      </div>
    </div>;
};