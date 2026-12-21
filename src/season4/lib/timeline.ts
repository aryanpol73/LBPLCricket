/**
 * Home "Match Timeline": which match cards to show, left to right.
 * Finished matches are hidden; a live match always comes first (far left), then the matches
 * still to play in match-number order. Match numbers without a saved row are still to play.
 */
export const timelineOrder = (total: number, matches: { match_no: number | null; status: string | null }[]) => {
  const status = new Map(matches.map((m) => [m.match_no, m.status]));
  const left = Array.from({ length: total }, (_, i) => i + 1).filter((no) => status.get(no) !== "completed");
  return [...left.filter((no) => status.get(no) === "live"), ...left.filter((no) => status.get(no) !== "live")];
};
