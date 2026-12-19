/**
 * Season 4 "Save full scorecard": draws the whole scorecard (both innings, every batter and bowler)
 * as one tall picture, 1080 px wide, in the Aurora Mix colours. Drawn on the phone, no outside library.
 */

export interface PicBatter {
  name: string;
  how: string;
  runs: number;
  balls: number;
  fours: number;
  sixes: number;
  notOut: boolean;
}

export interface PicBowler {
  name: string;
  overs: string;
  runs: number;
  wickets: number;
  economy: number;
}

export interface PicInnings {
  team: string;
  logo?: string | null;
  /** "1st innings" */
  label: string;
  score: string;
  overs: string;
  batting: PicBatter[];
  /** "11 (wd 6, nb 2, lb 3)" */
  extras?: string;
  /** Players who haven't batted, and the heading for them ("Did not bat" / "Yet to bat") */
  notBatted: string[];
  notBattedLabel: string;
  bowling: PicBowler[];
}

export interface PicTeam {
  name: string;
  logo?: string | null;
  score: string | null;
  overs?: string | null;
  dim?: boolean;
}

export interface ScorecardPicture {
  /** "LBPL Season 4 · Match 4 · League" */
  kicker: string;
  /** Batting-first team first (drawn on the left) */
  teams: [PicTeam, PicTeam];
  /** "Malkapur Risers won by 6 wickets", or null while live */
  result: string | null;
  /** "Sat 2 Jan 2027 · Malkapur" */
  sub: string;
  innings: PicInnings[];
}

const W = 1080;
const SIDE = 36;
const INNER = 26;
const FONT = '"Plus Jakarta Sans", "Inter", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
const LILAC = "#DCCFFF";
const SKY = "#7FB2FF";
const DIM = "#A79FD9";
const LINE = "rgba(255,255,255,0.08)";

/** Strike rate as cricket shows it: whole number, "-" before facing a ball. */
export const strikeRate = (runs: number, balls: number) => (balls > 0 ? String(Math.round((runs * 100) / balls)) : "-");

/** "Risers vs Tigers" -> "lbpl-scorecard-risers-vs-tigers.png" */
export const scorecardFileName = (a: string, b: string) =>
  `lbpl-scorecard-${`${a} vs ${b}`.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60)}.png`;

const fit = (ctx: CanvasRenderingContext2D, text: string, width: number) => {
  if (ctx.measureText(text).width <= width) return text;
  let t = text;
  while (t.length > 1 && ctx.measureText(`${t}…`).width > width) t = t.slice(0, -1);
  return `${t}…`;
};

const wrap = (ctx: CanvasRenderingContext2D, text: string, width: number) => {
  const lines: string[] = [];
  let line = "";
  for (const w of text.split(/\s+/)) {
    const next = line ? `${line} ${w}` : w;
    if (ctx.measureText(next).width <= width || !line) line = next;
    else {
      lines.push(line);
      line = w;
    }
  }
  if (line) lines.push(line);
  return lines;
};

const loadImage = (src: string | null | undefined) =>
  new Promise<HTMLImageElement | null>((resolve) => {
    if (!src) return resolve(null);
    const img = new Image();
    img.crossOrigin = "anonymous";
    const done = (ok: boolean) => resolve(ok ? img : null);
    const timer = setTimeout(() => done(false), 4000);
    img.onload = () => {
      clearTimeout(timer);
      done(true);
    };
    img.onerror = () => {
      clearTimeout(timer);
      done(false);
    };
    img.src = src;
  });

type Images = Map<string, HTMLImageElement | null>;

/**
 * Lays out (and, when draw is true, paints) the picture. Returns the height it needs, so the
 * canvas can be sized with a dry run first.
 */
const paint = (ctx: CanvasRenderingContext2D, p: ScorecardPicture, images: Images, draw: boolean, H: number) => {
  const text = (t: string, x: number, y: number, font: string, color: string, align: CanvasTextAlign = "left") => {
    if (!draw) return;
    ctx.font = font;
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.fillText(t, x, y);
  };
  const logo = (src: string | null | undefined, name: string, cx: number, cy: number, r: number, ring: number) => {
    if (!draw) return;
    if (ring) {
      const g = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
      g.addColorStop(0, "#2D55FF");
      g.addColorStop(0.5, "#8A3FE0");
      g.addColorStop(1, "#E0234E");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(cx, cy, r + ring, 0, Math.PI * 2);
      ctx.fill();
    }
    const img = src ? images.get(src) : null;
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.clip();
    if (img) {
      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
      ctx.drawImage(img, cx - r, cy - r, r * 2, r * 2);
    } else {
      ctx.fillStyle = "#2A2468";
      ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
      const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join("");
      ctx.font = `800 ${Math.round(r * 0.8)}px ${FONT}`;
      ctx.fillStyle = "#FFFFFF";
      ctx.textAlign = "center";
      ctx.fillText(initials, cx, cy + r * 0.28);
    }
    ctx.restore();
  };

  if (draw) {
    ctx.fillStyle = "#0D0B2A";
    ctx.fillRect(0, 0, W, H);
    const glow = (x: number, y: number, r: number, color: string) => {
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, color);
      g.addColorStop(1, "rgba(13,11,42,0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, Math.min(H, r * 1.2));
    };
    glow(0, 0, 900, "rgba(45,85,255,0.6)");
    glow(W, 0, 900, "rgba(224,35,78,0.55)");
    ctx.textBaseline = "alphabetic";
  }

  // Kicker and app icon
  let y = 74;
  ctx.font = `800 22px ${FONT}`;
  text(fit(ctx, p.kicker.toUpperCase(), W - SIDE * 2 - 90), SIDE + 6, y, `800 22px ${FONT}`, LILAC);
  const appIcon = images.get("/android-icon-192.png");
  if (draw && appIcon) {
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(W - SIDE - 64, 36, 64, 64, 16);
    ctx.clip();
    ctx.drawImage(appIcon, W - SIDE - 64, 36, 64, 64);
    ctx.restore();
  }

  // Both teams
  y = 120;
  const r = 54;
  p.teams.forEach((t, i) => {
    const cx = i === 0 ? W * 0.25 : W * 0.75;
    if (draw) ctx.globalAlpha = t.dim ? 0.72 : 1;
    logo(t.logo, t.name, cx, y + r, r, 5);
    ctx.font = `800 27px ${FONT}`;
    text(fit(ctx, t.name, W / 2 - 60), cx, y + r * 2 + 44, `800 27px ${FONT}`, "#FFFFFF", "center");
    text(t.score ?? "Yet to bat", cx, y + r * 2 + 98, `800 ${t.score ? 50 : 30}px ${FONT}`, "#FFFFFF", "center");
    if (t.score && t.overs) text(`${t.overs} overs`, cx, y + r * 2 + 132, `500 22px ${FONT}`, LILAC, "center");
    if (draw) ctx.globalAlpha = 1;
  });
  text("VS", W / 2, y + r + 12, `800 30px ${FONT}`, "rgba(220,207,255,0.6)", "center");
  y += r * 2 + 160;

  // Result band
  const bandH = 104;
  if (draw) {
    const g = ctx.createLinearGradient(SIDE, y, W - SIDE, y);
    g.addColorStop(0, "rgba(45,85,255,0.38)");
    g.addColorStop(0.55, "rgba(138,63,224,0.38)");
    g.addColorStop(1, "rgba(224,35,78,0.48)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.roundRect(SIDE, y, W - SIDE * 2, bandH, 24);
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.22)";
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.font = `800 31px ${FONT}`;
  text(fit(ctx, p.result ?? "Live · scorecard so far", W - SIDE * 2 - 40), W / 2, y + 46, `800 31px ${FONT}`, "#FFFFFF", "center");
  ctx.font = `600 22px ${FONT}`;
  text(fit(ctx, p.sub, W - SIDE * 2 - 40), W / 2, y + 80, `600 22px ${FONT}`, LILAC, "center");
  y += bandH + 28;

  // One card per innings
  const L = SIDE + INNER;
  const R = W - SIDE - INNER;
  const rule = (at: number, color = LINE) => {
    if (!draw) return;
    ctx.fillStyle = color;
    ctx.fillRect(L, at, R - L, 2);
  };
  for (const inn of p.innings) {
    const top = y;
    let cy = top + INNER;
    // Card background is painted after measuring, underneath (see below)
    const items: (() => void)[] = [];
    const later = (f: () => void) => items.push(f);

    const head = cy;
    later(() => logo(inn.logo, inn.team, L + 30, head + 30, 30, 0));
    later(() => {
      ctx.font = `800 40px ${FONT}`;
      const tot = inn.score;
      const totW = ctx.measureText(tot).width;
      ctx.font = `500 22px ${FONT}`;
      const ovW = ctx.measureText(` (${inn.overs} ov)`).width;
      text(tot, R - ovW, head + 44, `800 40px ${FONT}`, "#FFFFFF", "right");
      text(` (${inn.overs} ov)`, R, head + 44, `500 22px ${FONT}`, LILAC, "right");
      ctx.font = `800 28px ${FONT}`;
      text(fit(ctx, inn.team, R - ovW - totW - (L + 76) - 20), L + 76, head + 28, `800 28px ${FONT}`, "#FFFFFF");
      text(inn.label.toUpperCase(), L + 76, head + 56, `800 19px ${FONT}`, SKY);
    });
    cy += 76;
    later(() => rule(head + 74, "rgba(255,255,255,0.14)"));

    // Batting
    const bc = { r: R - 360, b: R - 268, f: R - 188, s: R - 108, sr: R };
    const bh = cy;
    later(() => {
      const f = `800 19px ${FONT}`;
      text("Batter", L, bh + 32, f, SKY);
      text("R", bc.r, bh + 32, f, SKY, "right");
      text("B", bc.b, bh + 32, f, SKY, "right");
      text("4s", bc.f, bh + 32, f, SKY, "right");
      text("6s", bc.s, bh + 32, f, SKY, "right");
      text("SR", bc.sr, bh + 32, f, SKY, "right");
    });
    cy += 46;
    for (const b of inn.batting) {
      const ry = cy;
      later(() => {
        rule(ry);
        ctx.font = `700 24px ${FONT}`;
        const nm = fit(ctx, b.name, bc.r - 70 - L);
        text(nm, L, ry + 34, `700 24px ${FONT}`, "#FFFFFF");
        if (b.notOut) text("*", L + ctx.measureText(nm).width + 4, ry + 34, `800 24px ${FONT}`, "#FF9AAE");
        ctx.font = `500 19px ${FONT}`;
        text(fit(ctx, b.how || "—", bc.r - 70 - L), L, ry + 62, `500 19px ${FONT}`, b.notOut ? "#3DDC97" : DIM);
        text(String(b.runs), bc.r, ry + 36, `800 26px ${FONT}`, "#FFFFFF", "right");
        const f = `500 23px ${FONT}`;
        text(String(b.balls), bc.b, ry + 36, f, LILAC, "right");
        text(String(b.fours), bc.f, ry + 36, f, LILAC, "right");
        text(String(b.sixes), bc.s, ry + 36, f, LILAC, "right");
        text(strikeRate(b.runs, b.balls), bc.sr, ry + 36, f, LILAC, "right");
      });
      cy += 80;
    }

    // Extras and who hasn't batted
    if (inn.extras) {
      const ry = cy;
      later(() => {
        rule(ry);
        text("Extras", L, ry + 34, `500 21px ${FONT}`, LILAC);
        text(inn.extras!, R, ry + 34, `700 21px ${FONT}`, "#FFFFFF", "right");
      });
      cy += 52;
    }
    if (inn.notBatted.length) {
      ctx.font = `500 21px ${FONT}`;
      const lines = wrap(ctx, inn.notBatted.join(", "), R - L);
      const ry = cy;
      later(() => {
        rule(ry);
        text(inn.notBattedLabel, L, ry + 34, `700 19px ${FONT}`, SKY);
        lines.forEach((ln, i) => text(ln, L, ry + 66 + i * 30, `500 21px ${FONT}`, DIM));
      });
      cy += 52 + lines.length * 30 + 6;
    }

    // Bowling
    if (inn.bowling.length) {
      cy += 14;
      const wc = { o: R - 350, r: R - 250, w: R - 150, e: R };
      const wh = cy;
      later(() => {
        const f = `800 19px ${FONT}`;
        text("Bowler", L, wh + 32, f, SKY);
        text("O", wc.o, wh + 32, f, SKY, "right");
        text("R", wc.r, wh + 32, f, SKY, "right");
        text("W", wc.w, wh + 32, f, SKY, "right");
        text("Econ", wc.e, wh + 32, f, SKY, "right");
      });
      cy += 46;
      for (const w of inn.bowling) {
        const ry = cy;
        later(() => {
          rule(ry);
          ctx.font = `700 24px ${FONT}`;
          text(fit(ctx, w.name, wc.o - 70 - L), L, ry + 38, `700 24px ${FONT}`, "#FFFFFF");
          const f = `500 23px ${FONT}`;
          text(w.overs, wc.o, ry + 38, f, LILAC, "right");
          text(String(w.runs), wc.r, ry + 38, f, LILAC, "right");
          text(String(w.wickets), wc.w, ry + 38, `800 26px ${FONT}`, w.wickets > 0 ? "#FF5A3C" : "#FFFFFF", "right");
          text(Number(w.economy || 0).toFixed(1), wc.e, ry + 38, f, LILAC, "right");
        });
        cy += 58;
      }
    }
    cy += INNER - 6;

    if (draw) {
      ctx.fillStyle = "#131038";
      ctx.beginPath();
      ctx.roundRect(SIDE, top, W - SIDE * 2, cy - top, 32);
      ctx.fill();
      ctx.strokeStyle = "rgba(127,178,255,0.28)";
      ctx.lineWidth = 2;
      ctx.stroke();
      items.forEach((f) => f());
    }
    y = cy + 28;
  }

  // Footer
  text("Full scorecard on the LBPL app", SIDE + 6, y + 30, `500 22px ${FONT}`, LILAC);
  text("lbplofficial.com", W - SIDE - 6, y + 30, `700 22px ${FONT}`, SKY, "right");
  return y + 64;
};

/** Draws the picture and returns it as a PNG. */
export const scorecardBlob = async (p: ScorecardPicture): Promise<Blob> => {
  const sources = ["/android-icon-192.png", ...p.teams.map((t) => t.logo), ...p.innings.map((i) => i.logo)].filter((s): s is string => !!s);
  const images: Images = new Map();
  await Promise.all([...new Set(sources)].map(async (s) => images.set(s, await loadImage(s))));
  if (document.fonts?.ready) await document.fonts.ready;

  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = 10;
  const ctx = canvas.getContext("2d")!;
  const H = Math.ceil(paint(ctx, p, images, false, 0));
  canvas.height = H;
  paint(ctx, p, images, true, H);
  return new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Couldn't make the picture"))), "image/png"),
  );
};
