import { ACTIVE_YEAR } from "@/config/season";

/**
 * Season feature switches.
 *
 * Season 4 keeps the app simple: Home, Matches, Points Table, Stats, Results, Teams, Gallery
 * and Settings. Community is hidden there, not deleted, and stays as it was in Season 3 (2026).
 * Set `community` to true to show it in every season (bottom nav, top menu, home page section,
 * settings and the /community page).
 */
export const FEATURES = {
  community: ACTIVE_YEAR === 2026,
};
