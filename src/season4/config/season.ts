/**
 * Which season the app shows, chosen with the 2026 / 2027 switch in the top bar.
 *
 *   2027 = Season 4 (default). While SEASON4_LOCAL_DATA is true, the app shows the Season 4
 *          teams and "TBD vs TBD" fixture slots from src/season4/data/data.ts and
 *          hides every Season 3 result, points row, stat, scorecard and gallery photo.
 *   2026 = Season 3: the original pages, styles and database client in src/. See src/main.tsx.
 *
 * The database has no season field yet, so while Season 4 is shown, changes to the season
 * tables are refused: they would change Season 3. Everything else works as normal.
 */

/** Turn off once Season 4 data has been entered in the database. */
export const SEASON4_LOCAL_DATA = true;

export type SeasonYear = 2026 | 2027;

const STORAGE_KEY = "lbpl_season_year";

const URL_PARAM = "season";

const savedYear = (): string | null => {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
};

const saveYear = (year: string) => {
  try {
    localStorage.setItem(STORAGE_KEY, year);
  } catch {
    /* storage blocked: the address still carries the season */
  }
};

/**
 * The season in the address (?season=2026) wins over the saved one. Switching puts it there
 * because some windows, such as an editor preview, can lose saved settings on reload.
 */
const readYear = (): SeasonYear => {
  const fromUrl = new URLSearchParams(window.location.search).get(URL_PARAM);
  if (fromUrl === "2026" || fromUrl === "2027") {
    saveYear(fromUrl);
    return fromUrl === "2026" ? 2026 : 2027;
  }
  return savedYear() === "2026" ? 2026 : 2027;
};

/** The season being shown, fixed for this page load (switching reloads the app). */
export const ACTIVE_YEAR: SeasonYear = readYear();

/** True while the app shows Season 4 from local data rather than the database. */
export const SEASON4_PREVIEW = ACTIVE_YEAR === 2027 && SEASON4_LOCAL_DATA;

const SEASONS = {
  2027: {
    number: 4,
    label: "Season 4",
    year: 2027,
    city: "Malkapur",
    datesLabel: "2–3 January 2027",
    /** Match days, in India time */
    days: ["2027-01-02", "2027-01-03"],
  },
  2026: {
    number: 3,
    label: "Season 3",
    year: 2026,
    city: "Pune",
    datesLabel: "3–4 January 2026",
    days: ["2026-01-03", "2026-01-04"],
  },
} as const;

export const SEASON = SEASONS[ACTIVE_YEAR];

/** Short day labels for match times, e.g. "Sat 2 Jan". Matches 1–18 are on day 1. */
export const matchDayLabel = (matchNo: number) => {
  const iso = matchNo <= 18 ? SEASON.days[0] : SEASON.days[1];
  return new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(iso));
};

/** Switch season and reload, so every page and query starts fresh in the chosen season. */
export const setSeasonYear = (year: SeasonYear, goTo?: string) => {
  if (!goTo && year === ACTIVE_YEAR) return;
  saveYear(String(year));
  // Keep the rest of the address: previews can need their own parameters to open
  const url = new URL(window.location.href);
  if (goTo) url.pathname = goTo;
  url.hash = "";
  url.searchParams.set(URL_PARAM, String(year));
  window.location.replace(url.href);
};
