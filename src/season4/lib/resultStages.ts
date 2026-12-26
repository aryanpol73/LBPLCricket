/** Stages of the Season 4 results table and their aurora-style colours. */

export type StageKey = "stage1" | "super12" | "semis" | "final";

export type Stage = {
  key: StageKey;
  /** Section title on the Results page. */
  title: string;
  /** Short label for the stage buttons. */
  short: string;
  /** Short tag under the match number. */
  tag: string;
  /** Header bar and active button gradient. */
  gradient: string;
  /** Main colour for borders and row tint. */
  colour: string;
  /** Readable light text colour for titles and idle buttons. */
  text: string;
  /** Text colour on top of the gradient. */
  onGradient: string;
};

export const STAGES: Stage[] = [
  {
    key: "stage1",
    title: "Stage 1",
    short: "Stage 1",
    tag: "Stage 1",
    gradient: "linear-gradient(100deg,#2D55FF,#8A3FE0,#E0234E)",
    colour: "#8A3FE0",
    text: "#7FB2FF",
    onGradient: "#FFFFFF",
  },
  {
    key: "super12",
    title: "Super 12",
    short: "Super 12",
    tag: "Super 12",
    gradient: "linear-gradient(100deg,#1E3FD8,#2D8BFF,#5FB4FF)",
    colour: "#2D8BFF",
    text: "#7FC4FF",
    onGradient: "#FFFFFF",
  },
  {
    key: "semis",
    title: "Semi-Finals",
    short: "Semi-Finals",
    tag: "SF",
    gradient: "linear-gradient(100deg,#E0234E,#F2581C,#FF9A2B)",
    colour: "#F2581C",
    text: "#FFB07A",
    onGradient: "#FFFFFF",
  },
  {
    key: "final",
    title: "Grand Final",
    short: "Final",
    tag: "Final",
    gradient: "linear-gradient(100deg,#FF8A1F,#FFB800,#FFE066)",
    colour: "#FFB800",
    text: "#FFD76A",
    onGradient: "#2A1600",
  },
];

/** Stage of a match by its number (same split as the fixtures: 1–18, 19–30, 31–32, 33). */
export const stageOf = (matchNo: number | null | undefined): Stage => {
  const n = matchNo ?? 0;
  if (n >= 33) return STAGES[3];
  if (n >= 31) return STAGES[2];
  if (n >= 19) return STAGES[1];
  return STAGES[0];
};

/** Row background: the stage colour fading in from the left over the dark card colour. */
export const stageRowBackground = (stage: Stage) =>
  `linear-gradient(90deg, ${stage.colour}2E, ${stage.colour}10 60%, transparent), #16123C`;
