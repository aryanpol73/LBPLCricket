import { SEASON } from "@/season4/config/season";
import { getMatchPhase, getMatchTime } from "@/season4/lib/matchUtils";

/**
 * Season 4 teams: the 18 teams on the official "Jersey colour allocation" poster, in poster order.
 * Logos reuse a Season 3 crest only where the team name is the same; others show initials.
 * Captains, squads and jersey colours are not shown in the app yet.
 */
export interface Season4Team {
  id: string;
  name: string;
  short_name: string | null;
  home_city: string;
  logo_url: string | null;
}

const t = (slug: string, name: string, city: string, logo: string | null = null): Season4Team => ({
  id: `s4-${slug}`,
  name,
  short_name: null,
  home_city: city,
  logo_url: logo ? `/team-logos/${logo}.jpeg` : null,
});

export const SEASON4_TEAMS: Season4Team[] = [
  t("malkapur-risers", "Malkapur Risers", "Malkapur", "malkapur-risers"),
  t("malkapur", "Malkapur", "Malkapur"),
  t("puneri-yoddhas", "Puneri Yoddhas", "Pune"),
  t("puneri-paltan", "Puneri Paltan", "Pune", "puneri-paltan"),
  t("aflatoon-akola", "Aflatoon Akola", "Akola", "aflatoon-akola"),
  t("akot-avengers", "Akot Avengers", "Akot", "akot-avengers"),
  t("sharangdhar-mehkar", "Sharangdhar Mehkar", "Mehkar", "sharangdhar-mehkar"),
  t("shandaar-chikhli", "Shandaar Chikhli", "Chikhli"),
  t("buldhana-blasters", "Buldhana Blasters", "Buldhana", "buldhana-blasters"),
  t("nagpur-tigers", "Nagpur Tigers", "Nagpur", "nagpur-tigers"),
  t("dhamakedar-mumbai", "Dhamakedar Mumbai", "Mumbai", "dhamakedar-mumbai"),
  t("jmct", "JMCT", "Sakharkherda"),
  t("shree-balaji-mehkar", "Shree Balaji Mehkar", "Mehkar", "shri-balaji-mehkar"),
  t("ajey-akola", "Ajey Akola", "Akola", "ajey-akola"),
  t("damdarr-dongaon", "Damdarr Dongaon", "Dongaon", "damdar-dongaon"),
  t("nagpur-panthers", "Nagpur Panthers", "Nagpur", "nagpur-panthers"),
  t("wardha-reloaded", "Wardha Reloaded", "Wardha", "wardha-reloaded"),
  t("dhurandhar-sambhajinagar", "Dhurandhar Sambhajinagar", "Chhatrapati Sambhajinagar", "dhurandhar-sambhajinagar"),
];

/** Rows shaped like the `teams` table. */
export const season4TeamRows = () =>
  SEASON4_TEAMS.map((tm) => ({
    id: tm.id,
    name: tm.name,
    short_name: tm.short_name,
    logo_url: tm.logo_url,
    home_city: tm.home_city,
    fun_fact: null,
    created_at: "2026-12-15T00:00:00Z",
  }));

/** Squads (including captains) are added once they are confirmed. */
export const season4PlayerRows = () => [] as Record<string, unknown>[];

/** "7:00 AM" on a given IST day -> ISO timestamp. */
const istIso = (day: string, time: string) => {
  const m = time.match(/(\d+):(\d+)\s*(AM|PM)/i);
  if (!m) return `${day}T00:00:00+05:30`;
  let h = Number(m[1]) % 12;
  if (m[3].toUpperCase() === "PM") h += 12;
  return `${day}T${String(h).padStart(2, "0")}:${m[2]}:00+05:30`;
};

/**
 * Fixture slots until the real fixtures are announced: the same 33 slots and times as last
 * season (18 on day 1, 15 on day 2), every team "TBD", nothing played yet.
 */
export const season4MatchRows = () =>
  Array.from({ length: 33 }, (_, i) => {
    const no = i + 1;
    const day = no <= 18 ? SEASON.days[0] : SEASON.days[1];
    const start = getMatchTime(no).split(" - ")[0];
    const phase = getMatchPhase(no);
    return {
      id: `s4-match-${no}`,
      match_no: no,
      match_date: istIso(day, start),
      team_a_id: null,
      team_b_id: null,
      team_a_score: null,
      team_b_score: null,
      status: "upcoming",
      winner_id: null,
      player_of_match_id: null,
      match_phase: phase === "League Stage" ? "league1" : phase === "Round 2" ? "league2" : phase === "Semi Final" ? "semifinal" : "final",
      group_name: null,
      round_no: no <= 18 ? 1 : no <= 30 ? 2 : no <= 32 ? 3 : 4,
      venue: "Malkapur",
      scorer_link: null,
      cricheroes_match_id: null,
      youtube_stream_url: null,
      video_highlight_url: null,
      created_at: "2026-12-15T00:00:00Z",
    };
  });
