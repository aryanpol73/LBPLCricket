/**
 * Season 4 feature switches.
 *
 * Season 4 keeps the app simple: Home, Matches, Points Table, Stats, Results, Teams, Players
 * and Settings. Community, Sponsors and Gallery are hidden, not deleted: set one to true to
 * show it again in Season 4 (home section, menus and page).
 * Season 3 (2026) has its own pages in src/ and keeps all of them.
 */
export const FEATURES: { community: boolean; sponsors: boolean; gallery: boolean } = {
  community: false,
  sponsors: false,
  gallery: false,
};
