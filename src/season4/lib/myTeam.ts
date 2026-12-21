/**
 * "Your team": the one team a fan supports, kept on this phone only.
 *
 * The fan is asked once, by a full-screen question after about 2 minutes of using the app
 * (counted across visits). Skip or Save both end the question for good; after either one the
 * app opens the Teams page, which shows a one-time message and the "Your team" card.
 */

export const MY_TEAM_KEY = "lbpl_s4_my_team";
const ASKED_KEY = "lbpl_s4_team_asked";
const USED_KEY = "lbpl_s4_used_ms";
const NOTICE_KEY = "lbpl_s4_team_notice";

/** How long someone uses the app before the question appears. */
export const ASK_AFTER_MS = 2 * 60 * 1000;

/** Pages where the question may appear. Never on a match being watched, admin, sign-in or settings. */
const ASK_PATHS = new Set(["/", "/matches", "/points-table", "/stats"]);

export type TeamNotice = "saved" | "skipped";

/** Should the question appear now? */
export const shouldAsk = (s: { usedMs: number; asked: boolean; hasTeam: boolean; path: string; dialogOpen: boolean }) =>
  !s.asked && !s.hasTeam && s.usedMs >= ASK_AFTER_MS && ASK_PATHS.has(s.path) && !s.dialogOpen;

/** The next `count` matches of a team still to be played (live first, then by start time). */
export const nextMatchesFor = <T extends { team_a_id: string | null; team_b_id: string | null; status: string | null; match_date: string; match_no?: number | null }>(
  matches: T[],
  teamId: string,
  count = 2,
) =>
  matches
    .filter((m) => (m.team_a_id === teamId || m.team_b_id === teamId) && m.status !== "completed" && m.status !== "abandoned")
    .sort((a, b) => {
      if ((a.status === "live") !== (b.status === "live")) return a.status === "live" ? -1 : 1;
      const t = new Date(a.match_date).getTime() - new Date(b.match_date).getTime();
      return t || (a.match_no ?? 0) - (b.match_no ?? 0);
    })
    .slice(0, count);

const read = (key: string) => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};
const write = (key: string, value: string | null) => {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {
    /* storage blocked */
  }
};

const listeners = new Set<() => void>();
/** Hear when the saved team changes (on this page). */
export const onMyTeamChange = (fn: () => void) => {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
};

export const getMyTeam = () => read(MY_TEAM_KEY);

export const setMyTeam = (teamId: string | null) => {
  write(MY_TEAM_KEY, teamId);
  write(ASKED_KEY, "1");
  listeners.forEach((fn) => fn());
};

export const teamAsked = () => read(ASKED_KEY) === "1";
export const markTeamAsked = () => write(ASKED_KEY, "1");

export const usedMs = () => Number(read(USED_KEY)) || 0;
export const addUsedMs = (ms: number) => write(USED_KEY, String(usedMs() + ms));

/** A message for the Teams page to show once. */
export const setTeamNotice = (notice: TeamNotice) => write(NOTICE_KEY, notice);
/** The waiting message, if any. */
export const peekTeamNotice = (): TeamNotice | null => {
  const n = read(NOTICE_KEY);
  return n === "saved" || n === "skipped" ? n : null;
};
/** Clears the message once shown, so it never appears again on a later visit to Teams. */
export const clearTeamNotice = () => write(NOTICE_KEY, null);
