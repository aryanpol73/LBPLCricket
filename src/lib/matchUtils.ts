// Shared match utilities for consistent data across components

export const TOTAL_MATCHES = 33;

// Match time slots
// Match time slots based on tournament schedule
export const getMatchTime = (matchNo: number): string => {
  const times: Record<number, string> = {
    // Day 1 (Jan 3, 2026)
    1: "7:00 AM - 7:45 AM",
    2: "7:50 AM - 8:35 AM",
    3: "8:40 AM - 9:25 AM",
    4: "9:30 AM - 10:15 AM",
    5: "10:20 AM - 11:05 AM",
    6: "11:10 AM - 11:55 AM",
    7: "12:00 PM - 12:45 PM",
    8: "12:50 PM - 1:35 PM",
    9: "1:40 PM - 2:25 PM",
    10: "2:30 PM - 3:15 PM",
    11: "3:20 PM - 4:05 PM",
    12: "4:10 PM - 4:55 PM",
    // Felicitation Program 5:00 PM - 6:00 PM
    13: "6:10 PM - 6:55 PM",
    14: "7:00 PM - 7:45 PM",
    15: "7:50 PM - 8:35 PM",
    16: "8:40 PM - 9:25 PM",
    17: "9:30 PM - 10:15 PM",
    18: "10:20 PM - 11:05 PM",
    // Day 2 (Jan 4, 2026)
    19: "7:00 AM - 7:45 AM",
    20: "7:50 AM - 8:35 AM",
    21: "8:40 AM - 9:25 AM",
    22: "9:30 AM - 10:15 AM",
    23: "10:20 AM - 11:05 AM",
    24: "11:10 AM - 11:55 AM",
    25: "12:00 PM - 12:45 PM",
    26: "12:50 PM - 1:35 PM",
    27: "1:40 PM - 2:25 PM",
    28: "2:30 PM - 3:15 PM",
    29: "3:20 PM - 4:05 PM",
    30: "4:10 PM - 4:55 PM",
    31: "5:10 PM - 5:55 PM",
    32: "6:00 PM - 6:45 PM",
    33: "7:00 PM - 7:45 PM",
  };
  return times[matchNo] || "TBD";
};

// Get match phase label
export const getMatchPhase = (matchNo: number): string => {
  if (matchNo >= 1 && matchNo <= 18) return "League Stage";
  if (matchNo >= 19 && matchNo <= 30) return "Round 2";
  if (matchNo >= 31 && matchNo <= 32) return "Semi Final";
  if (matchNo === 33) return "Grand Final";
  return "";
};

// Season 4 "Aurora Mix" phase colours:
// League = royal blue · Round 2 = violet · Semi Finals = ruby · Grand Final = champagne gold

// Get background color style based on match number (for MatchesSection)
export const getMatchStyle = (matchNo: number): React.CSSProperties => {
  // Match 1-18: Royal blue
  if (matchNo >= 1 && matchNo <= 18) {
    return {
      background: "linear-gradient(135deg, #1B2A8F 0%, #2D55FF 100%)",
      border: "1px solid rgba(127, 178, 255, 0.45)",
    };
  }
  // Match 19-30: Violet
  if (matchNo >= 19 && matchNo <= 30) {
    return {
      background: "linear-gradient(135deg, #4B1F94 0%, #8A3FE0 100%)",
      border: "1px solid rgba(220, 207, 255, 0.45)",
    };
  }
  // Match 31-32: Ruby (Semi Finals)
  if (matchNo >= 31 && matchNo <= 32) {
    return {
      background: "linear-gradient(135deg, #8A1535 0%, #E0234E 100%)",
      border: "1px solid rgba(255, 154, 174, 0.5)",
    };
  }
  // Match 33: Champagne gold (Final)
  if (matchNo === 33) {
    return {
      background: "linear-gradient(135deg, #F7D774 0%, #F5C542 55%, #C9962A 100%)",
      border: "1px solid #F5C542",
    };
  }
  return {};
};

// Get Tailwind classes for timeline cards
export const getMatchTimelineClasses = (matchNo: number): string => {
  // Match 1-18: Royal blue
  if (matchNo >= 1 && matchNo <= 18) {
    return "bg-gradient-to-br from-[#1B2A8F] to-[#2D55FF] border-[#7FB2FF]/40 hover:shadow-[0_0_24px_rgba(45,85,255,0.55)]";
  }
  // Match 19-30: Violet
  if (matchNo >= 19 && matchNo <= 30) {
    return "bg-gradient-to-br from-[#4B1F94] to-[#8A3FE0] border-[#DCCFFF]/40 hover:shadow-[0_0_24px_rgba(138,63,224,0.55)]";
  }
  // Match 31-32: Ruby (Semi Finals)
  if (matchNo >= 31 && matchNo <= 32) {
    return "bg-gradient-to-br from-[#8A1535] to-[#E0234E] border-[#FF9AAE]/50 hover:shadow-[0_0_24px_rgba(224,35,78,0.55)]";
  }
  // Match 33: Champagne gold (Final)
  return "bg-gradient-to-br from-[#F7D774] via-[#F5C542] to-[#C9962A] border-[#F5C542]/60 hover:shadow-[0_0_24px_rgba(245,197,66,0.5)]";
};

// Get text colors based on match number
export const getMatchTextColors = (matchNo: number): { text: string; subtext: string } => {
  // Final match has a light gold background, needs dark text
  if (matchNo === 33) {
    return { text: "text-[#0D0B2A]", subtext: "text-[#0D0B2A]/75" };
  }
  return { text: "text-white", subtext: "text-white/80" };
};

// Generate CricHeroes embed URL from match ID
// Uses the tournament-embed format which allows iframe embedding
export const generateCricHeroesUrl = (cricHeroesMatchId: string): string => {
  return `https://cricheroes.com/tournament-embed/1/1735717/lbpl-season-3/match/${cricHeroesMatchId}`;
};
