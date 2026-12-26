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

// Get match phase label. Both seasons number their stages the same way, but Season 4 has its own names
export const getMatchPhase = (matchNo: number, season: 3 | 4 = 4): string => {
  if (matchNo >= 1 && matchNo <= 18) return season === 3 ? "League Stage" : "Stage 1";
  if (matchNo >= 19 && matchNo <= 30) return season === 3 ? "Round 2" : "Super 12";
  if (matchNo >= 31 && matchNo <= 32) return "Semi Final";
  if (matchNo === 33) return "Grand Final";
  return "";
};

// Stage colours, kept from Season 3 (the user wants these on every match card):
// Stage 1 = blue · Super 12 = purple · Semi Finals = orange · Grand Final = gold (dark text)

// Get background color style based on match number (Matches page, MatchesSection)
export const getMatchStyle = (matchNo: number): React.CSSProperties => {
  if (matchNo >= 1 && matchNo <= 18) {
    return { background: "linear-gradient(135deg, #1e3a5f 0%, #2a5298 50%, #1e3a5f 100%)", border: "2px solid #3b82f6" };
  }
  if (matchNo >= 19 && matchNo <= 30) {
    return { background: "linear-gradient(135deg, #7c3aed 0%, #a855f7 50%, #7c3aed 100%)", border: "2px solid #a855f7" };
  }
  if (matchNo >= 31 && matchNo <= 32) {
    return { background: "linear-gradient(135deg, #ea580c 0%, #f97316 50%, #ea580c 100%)", border: "2px solid #f97316" };
  }
  if (matchNo === 33) {
    return { background: "linear-gradient(135deg, #eab308 0%, #facc15 50%, #eab308 100%)", border: "2px solid #facc15" };
  }
  return {};
};

// Get Tailwind classes for the home page Match Timeline cards (same stage colours)
export const getMatchTimelineClasses = (matchNo: number): string => {
  if (matchNo >= 1 && matchNo <= 18) {
    return "bg-gradient-to-br from-[#1e3a5f] via-[#2a5298] to-[#1e3a5f] border-[#3b82f6] hover:shadow-[0_0_24px_rgba(59,130,246,0.5)]";
  }
  if (matchNo >= 19 && matchNo <= 30) {
    return "bg-gradient-to-br from-[#7c3aed] via-[#a855f7] to-[#7c3aed] border-[#a855f7] hover:shadow-[0_0_24px_rgba(168,85,247,0.5)]";
  }
  if (matchNo >= 31 && matchNo <= 32) {
    return "bg-gradient-to-br from-[#ea580c] via-[#f97316] to-[#ea580c] border-[#f97316] hover:shadow-[0_0_24px_rgba(249,115,22,0.5)]";
  }
  return "bg-gradient-to-br from-[#eab308] via-[#facc15] to-[#eab308] border-[#facc15] hover:shadow-[0_0_24px_rgba(250,204,21,0.5)]";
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

/** "Puneri Paltan won the toss and chose to bowl" -> the team that batted first, if it can tell. */
export const battedFirst = (toss: string | null | undefined, a: string, b: string): "a" | "b" | null => {
  const m = toss?.match(/^(.+?) won the toss and (?:chose|elected|opted) to (bat|bowl|field)/i);
  if (!m) return null;
  const winner = m[1].trim().toLowerCase();
  const isA = winner === a.trim().toLowerCase();
  const isB = winner === b.trim().toLowerCase();
  if (!isA && !isB) return null;
  const bats = m[2].toLowerCase() === "bat";
  return isA === bats ? "a" : "b";
};
