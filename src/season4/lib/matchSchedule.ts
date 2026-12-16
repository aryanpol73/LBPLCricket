/** All displayed match dates and start times use the saved timestamp in India time. */
const timeZone = "Asia/Kolkata";
const dateOf = (iso?: string | null) => {
  const date = iso ? new Date(iso) : null;
  return date && Number.isFinite(date.getTime()) ? date : null;
};
export const matchStartTime = (iso?: string | null): string => {
  const date = dateOf(iso);
  return date ? new Intl.DateTimeFormat("en-US", { timeZone, hour: "numeric", minute: "2-digit" }).format(date) : "TBD";
};
export const matchDayLabel = (iso?: string | null): string => {
  const date = dateOf(iso);
  return date ? new Intl.DateTimeFormat("en-GB", { timeZone, weekday: "short", day: "numeric", month: "short" }).format(date) : "Date TBD";
};
export const matchDayKey = (iso?: string | null): string => {
  const date = dateOf(iso);
  return date ? new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(date) : "TBD";
};
/** Group by actual saved day, even when match numbers are no longer chronological. */
export const groupMatchesByDay = <T extends { match_date: string }>(matches: T[]) => {
  const days = new Map<string, { key: string; label: string; matches: T[] }>();
  for (const match of matches) {
    const key = matchDayKey(match.match_date);
    if (!days.has(key)) days.set(key, { key, label: matchDayLabel(match.match_date), matches: [] });
    days.get(key)!.matches.push(match);
  }
  return [...days.values()].sort((a, b) => a.key.localeCompare(b.key));
};
