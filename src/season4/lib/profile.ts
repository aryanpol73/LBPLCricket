/** Helpers for the Season 4 player profile details that come from the players' form. */

const HANDLE = /^[A-Za-z0-9._]{1,30}$/;

/**
 * Turns what the player wrote for Instagram ("@name", "name", or a link) into a profile link.
 * Returns "" for an empty answer and null when it can't be read as an Instagram profile.
 */
export const instagramUrl = (raw: string): string | null => {
  let t = raw.trim();
  if (!t) return "";
  t = t.replace(/^https?:\/\//i, "").replace(/^(www\.|m\.)/i, "");
  if (/^(instagram\.com|instagr\.am)\//i.test(t)) t = t.replace(/^[^/]+\//, "").split(/[/?#]/)[0];
  t = t.replace(/^@/, "");
  return HANDLE.test(t) ? `https://instagram.com/${t}` : null;
};

/** "@name" for a saved Instagram link, for showing on the player page. */
export const instagramHandle = (url: string | null | undefined): string | null => {
  if (!url) return null;
  const m = url.match(/instagram\.com\/([A-Za-z0-9._]+)/i);
  return m ? `@${m[1]}` : null;
};

/**
 * Where to crop a photo to a square: the middle across, and a little above the middle
 * down a tall photo, where faces usually are.
 */
export const squareCrop = (width: number, height: number) => {
  const side = Math.min(width, height);
  return { side, x: Math.round((width - side) / 2), y: Math.round((height - side) * (height > width ? 0.2 : 0.5)) };
};
