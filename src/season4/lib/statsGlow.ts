/** Colours for the Season 4 Player Statistics page ("glow from left" rows and the top 3 podium). */

const STOPS = ["#2D55FF", "#8A3FE0", "#E0234E"] as const; // blue → violet → ruby

const toRgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const toHex = (rgb: number[]) => "#" + rgb.map((v) => Math.round(v).toString(16).padStart(2, "0")).join("").toUpperCase();

/** The aurora colour at position t (0 = blue, 0.5 = violet, 1 = ruby). */
export const auroraAt = (t: number): string => {
  const x = Math.min(Math.max(Number.isFinite(t) ? t : 0, 0), 1) * (STOPS.length - 1);
  const i = Math.min(Math.floor(x), STOPS.length - 2);
  const f = x - i;
  const a = toRgb(STOPS[i]);
  const b = toRgb(STOPS[i + 1]);
  return toHex(a.map((v, k) => v + (b[k] - v) * f));
};

/**
 * Colour of a list row. The rows flow from `from` to ruby down the list.
 * Under the podium the list starts at violet (from = 0.5); a search result list starts at blue (from = 0).
 */
export const rowColour = (index: number, count: number, from = 0.5): string =>
  auroraAt(count <= 1 ? from : from + ((1 - from) * index) / (count - 1));

/** Background of a row: the row colour glowing in from the left over the dark card colour. */
export const rowGlow = (colour: string) =>
  `radial-gradient(130% 220% at 0% 50%, ${colour}EE 0%, ${colour}88 30%, transparent 72%), #16123C`;

const rise = (colour: string, size = "160% 90%", at = "50% 100%") =>
  `radial-gradient(${size} at ${at}, ${colour}EE 0%, ${colour}88 30%, transparent 72%)`;

export type PodiumStyle = { background: string; border: string; badge: string };

/** No. 1 = the full aurora mix, No. 2 = sky blue, No. 3 = ruby. Glow rises from the bottom of the card. */
export const PODIUM: Record<1 | 2 | 3, PodiumStyle> = {
  1: {
    background: `${rise("#2D55FF", "120% 90%", "0% 100%")}, ${rise("#E0234E", "120% 90%", "100% 100%")}, ${rise("#8A3FE0", "90% 70%")}, #16123C`,
    border: "#B07CFF",
    badge: "linear-gradient(135deg,#2D55FF,#8A3FE0,#E0234E)",
  },
  2: { background: `${rise("#2D8BFF")}, #16123C`, border: "#4FA8FF", badge: "linear-gradient(135deg,#7FD4FF,#2D8BFF)" },
  3: { background: `${rise("#E0234E")}, #16123C`, border: "#E0234E99", badge: "linear-gradient(135deg,#FF9AAE,#E0234E)" },
};
