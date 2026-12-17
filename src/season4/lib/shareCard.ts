/**
 * Season 4 "Save as picture": draws a share card (1080×1350, the WhatsApp/Instagram portrait size)
 * in the Aurora Mix colours, with no outside library and no screenshots of the page.
 */

export interface CardRow {
  /** Left text, e.g. a team or a player name */
  label: string;
  /** Right text, e.g. "84/3" */
  value: string;
  /** Small grey text under the label, e.g. "(8.2 ov)" or a team name */
  note?: string;
  /** Draw this row brighter (the winner) */
  strong?: boolean;
}

export interface CardContent {
  /** Small line at the top, e.g. "LBPL SEASON 4 · MATCH 4" */
  kicker: string;
  /** Big heading, e.g. "Risers vs Royals" or a player's name */
  title: string;
  subtitle?: string;
  rows: CardRow[];
  /** Gold line at the bottom, e.g. the result */
  highlight?: string;
}

const W = 1080;
const H = 1350;
const FONT = '"Plus Jakarta Sans", "Inter", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';

/** Splits text into lines that fit the width (at most `max` lines, the last one shortened). */
const wrap = (ctx: CanvasRenderingContext2D, text: string, width: number, max: number) => {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let line = "";
  for (const w of words) {
    const next = line ? `${line} ${w}` : w;
    if (ctx.measureText(next).width <= width || !line) line = next;
    else {
      lines.push(line);
      line = w;
    }
  }
  if (line) lines.push(line);
  if (lines.length > max) {
    const kept = lines.slice(0, max);
    let last = kept[max - 1];
    while (ctx.measureText(`${last}…`).width > width && last.length > 1) last = last.slice(0, -1);
    kept[max - 1] = `${last}…`;
    return kept;
  }
  return lines;
};

const fit = (ctx: CanvasRenderingContext2D, text: string, width: number) => {
  if (ctx.measureText(text).width <= width) return text;
  let t = text;
  while (t.length > 1 && ctx.measureText(`${t}…`).width > width) t = t.slice(0, -1);
  return `${t}…`;
};

export const drawCard = (canvas: HTMLCanvasElement, c: CardContent) => {
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;

  // Ground and aurora glows
  ctx.fillStyle = "#0D0B2A";
  ctx.fillRect(0, 0, W, H);
  const glow = (x: number, y: number, r: number, color: string) => {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color);
    g.addColorStop(1, "rgba(13,11,42,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  };
  glow(0, 0, 900, "rgba(45,85,255,0.85)");
  glow(W, 0, 900, "rgba(224,35,78,0.75)");
  glow(W / 2, 380, 700, "rgba(138,63,224,0.45)");

  const pad = 80;
  let y = 150;

  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = "#DCCFFF";
  ctx.font = `700 36px ${FONT}`;
  ctx.fillText(fit(ctx, c.kicker.toUpperCase(), W - pad * 2), pad, y);

  y += 100;
  ctx.fillStyle = "#FFFFFF";
  ctx.font = `800 84px ${FONT}`;
  for (const line of wrap(ctx, c.title, W - pad * 2, 2)) {
    ctx.fillText(line, pad, y);
    y += 96;
  }
  if (c.subtitle) {
    ctx.fillStyle = "#7FB2FF";
    ctx.font = `600 40px ${FONT}`;
    ctx.fillText(fit(ctx, c.subtitle, W - pad * 2), pad, y);
    y += 30;
  }

  // Rows on a flat indigo card with a thin aurora edge
  y += 40;
  const rowH = c.rows.length > 4 ? 118 : 150;
  const cardH = Math.max(rowH * c.rows.length + 40, 120);
  const edge = ctx.createLinearGradient(pad, y, W - pad, y + cardH);
  edge.addColorStop(0, "#2D55FF");
  edge.addColorStop(0.5, "#8A3FE0");
  edge.addColorStop(1, "#E0234E");
  ctx.fillStyle = edge;
  ctx.beginPath();
  ctx.roundRect(pad - 3, y - 3, W - pad * 2 + 6, cardH + 6, 44);
  ctx.fill();
  ctx.fillStyle = "#131038";
  ctx.beginPath();
  ctx.roundRect(pad, y, W - pad * 2, cardH, 42);
  ctx.fill();

  let ry = y + 20;
  c.rows.forEach((r, i) => {
    if (i > 0) {
      ctx.fillStyle = "rgba(255,255,255,0.1)";
      ctx.fillRect(pad + 40, ry, W - pad * 2 - 80, 2);
    }
    const mid = ry + rowH / 2;
    ctx.font = `800 ${rowH > 130 ? 72 : 60}px ${FONT}`;
    const valueW = ctx.measureText(r.value).width;
    ctx.fillStyle = r.strong === false ? "rgba(255,255,255,0.7)" : "#FFFFFF";
    ctx.fillText(r.value, W - pad - 40 - valueW, mid + (rowH > 130 ? 24 : 20));

    const labelW = W - pad * 2 - 80 - valueW - 30;
    ctx.font = `700 ${rowH > 130 ? 46 : 40}px ${FONT}`;
    ctx.fillStyle = r.strong === false ? "rgba(255,255,255,0.75)" : "#FFFFFF";
    ctx.fillText(fit(ctx, r.label, labelW), pad + 40, r.note ? mid - 4 : mid + 14);
    if (r.note) {
      ctx.font = `500 32px ${FONT}`;
      ctx.fillStyle = "#DCCFFF";
      ctx.fillText(fit(ctx, r.note, labelW), pad + 40, mid + 40);
    }
    ry += rowH;
  });
  y += cardH + 70;

  if (c.highlight) {
    ctx.fillStyle = "#F5C542";
    ctx.font = `800 52px ${FONT}`;
    for (const line of wrap(ctx, c.highlight, W - pad * 2, 3)) {
      if (y > H - 170) break;
      ctx.fillText(line, pad, y);
      y += 64;
    }
  }

  // Footer
  ctx.fillStyle = "rgba(255,255,255,0.12)";
  ctx.fillRect(pad, H - 140, W - pad * 2, 2);
  ctx.fillStyle = "#FFFFFF";
  ctx.font = `800 40px ${FONT}`;
  ctx.fillText("LBPL Cricket", pad, H - 76);
  ctx.fillStyle = "#7FB2FF";
  ctx.font = `600 36px ${FONT}`;
  const site = "lbplofficial.com";
  ctx.fillText(site, W - pad - ctx.measureText(site).width, H - 76);
};

export const cardBlob = (c: CardContent) =>
  new Promise<Blob>((resolve, reject) => {
    const canvas = document.createElement("canvas");
    drawCard(canvas, c);
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Couldn't make the picture"))), "image/png");
  });

/** "Risers vs Royals" -> "lbpl-risers-vs-royals.png" */
export const fileName = (title: string) =>
  `lbpl-${title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || "card"}.png`;

/** WhatsApp link that opens a chat picker with the text filled in. */
export const whatsappLink = (text: string) => `https://wa.me/?text=${encodeURIComponent(text)}`;
