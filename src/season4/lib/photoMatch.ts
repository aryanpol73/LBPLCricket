/**
 * Guesses which player a photo from the Google Form's Drive folder belongs to.
 * Google Forms saves uploads as "<original file name> - <uploader's Google name>.jpg",
 * so the name after the last " - " is tried first, then the whole file name.
 * The guess is only a starting answer: the admin checks every photo before saving.
 */

export type MatchPerson = { id: string; full_name: string; nickname?: string | null };
/** sameName: two or more players have the name on the photo, so the admin must pick the right one. */
export type PhotoGuess = { personId: string | null; sure: boolean; sameName?: boolean };

const words = (text: string) =>
  text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z]+/g, " ")
    .trim()
    .split(" ")
    .filter((w) => w.length > 1);

/** The uploader's name from a Google Forms file name, or null when the name has no " - ". */
export const uploaderName = (fileName: string) => {
  const base = fileName.replace(/\.[a-z0-9]{2,5}$/i, "");
  const at = base.lastIndexOf(" - ");
  return at >= 0 ? base.slice(at + 3).trim() || null : null;
};

const closeEnough = (a: string, b: string) => {
  if (a === b) return true;
  if (Math.min(a.length, b.length) < 4 || Math.abs(a.length - b.length) > 1) return false;
  // One letter added, removed or changed (Saoji / Saoaji, Umalkar / Umalker).
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  const [x, y] = [a.slice(i), b.slice(i)];
  return x.slice(1) === y.slice(1) || x.slice(1) === y || x === y.slice(1);
};

/** 0 to 1: how many of the player's name words appear in the file's words. */
const score = (fileWords: string[], person: MatchPerson) => {
  const name = words(person.full_name);
  if (name.length === 0 || fileWords.length === 0) return 0;
  const exact = name.filter((w) => fileWords.includes(w)).length;
  const near = name.filter((w) => !fileWords.includes(w) && fileWords.some((f) => closeEnough(f, w))).length;
  return (exact + near * 0.8) / name.length;
};

export const guessPlayer = (fileName: string, people: MatchPerson[]): PhotoGuess => {
  const uploader = uploaderName(fileName);
  for (const source of uploader ? [uploader, fileName] : [fileName]) {
    const fileWords = words(source);
    const ranked = people
      .map((p) => ({ p, s: score(fileWords, p) }))
      .filter((r) => r.s >= 0.75)
      .sort((a, b) => b.s - a.s);
    if (ranked.length === 0) continue;
    const [best, next] = ranked;
    // Two players fit equally well (same name in two teams): let the admin pick.
    if (next && next.s === best.s) return { personId: null, sure: false, sameName: best.p.full_name.toLowerCase() === next.p.full_name.toLowerCase() };
    const name = words(best.p.full_name);
    const sure = best.s === 1 && name.length >= 2 && name.every((w) => fileWords.includes(w)) && (!next || next.s < 0.75);
    return { personId: best.p.id, sure };
  }
  return { personId: null, sure: false };
};

/** Ids chosen for more than one photo. Each player can get only one photo per import. */
export const doubleChosen = (chosen: (string | null)[]) => {
  const seen = new Set<string>();
  const twice = new Set<string>();
  for (const id of chosen) {
    if (!id) continue;
    if (seen.has(id)) twice.add(id);
    seen.add(id);
  }
  return twice;
};
