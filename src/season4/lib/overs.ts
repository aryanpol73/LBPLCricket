/** Overs are stored as legal balls: 1.3 overs = 9 balls. */

/** "1.3" -> 9. Returns null when the text is not a valid overs value (e.g. "1.6" or "abc"). */
export const oversToBalls = (overs: string | number | null | undefined): number | null => {
  const text = String(overs ?? "").trim();
  if (text === "") return 0;
  const m = text.match(/^(\d+)(?:\.([0-5]))?$/);
  if (!m) return null;
  return Number(m[1]) * 6 + Number(m[2] ?? 0);
};

/** 9 -> "1.3" */
export const ballsToOvers = (balls: number | null | undefined): string => {
  const b = Math.max(0, Math.trunc(balls ?? 0));
  return `${Math.floor(b / 6)}.${b % 6}`;
};
