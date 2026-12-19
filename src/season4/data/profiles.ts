import { useQuery } from "@tanstack/react-query";
import { supabase as database } from "@/integrations/supabase/client";
import { squareCrop } from "@/season4/lib/profile";

/** The form details of one Season 4 person (s4_people). */
export type PersonProfile = {
  id: string;
  full_name: string;
  nickname: string | null;
  photo_url: string | null;
  city: string | null;
  instagram_url: string | null;
  s3_team_name: string | null;
  s3_player_id: string | null;
};

export const PHOTO_BUCKET = "s4-player-photos";
export const PROFILE_COLUMNS = "id, full_name, nickname, photo_url, city, instagram_url, s3_team_name, s3_player_id";
export const PROFILES_KEY = ["s4-profiles"] as const;

/**
 * Every Season 4 person's profile, by id (the same id as s4_players.id). Until the profile
 * columns exist in the database this quietly returns nothing, so pages keep showing initials.
 */
export const usePeopleProfiles = () =>
  useQuery({
    queryKey: PROFILES_KEY,
    staleTime: 5 * 60_000,
    queryFn: async () => {
      const { data, error } = await database.from("s4_people").select(PROFILE_COLUMNS);
      if (error) return new Map<string, PersonProfile>();
      return new Map((data as PersonProfile[]).map((p) => [p.id, p]));
    },
  });

const loadImage = async (file: File): Promise<ImageBitmap | HTMLImageElement> => {
  try {
    return await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    const url = URL.createObjectURL(file);
    try {
      const img = new Image();
      img.src = url;
      await img.decode();
      return img;
    } finally {
      URL.revokeObjectURL(url);
    }
  }
};

/** Crops a photo to a square and shrinks it to a small JPEG, so pages stay quick on phones. */
export const preparePhoto = async (file: File, size = 600): Promise<Blob> => {
  let img: ImageBitmap | HTMLImageElement;
  try {
    img = await loadImage(file);
  } catch {
    throw new Error("This photo couldn't be opened. Try a JPG or PNG photo.");
  }
  const { side, x, y } = squareCrop(img.width, img.height);
  const out = Math.min(size, side);
  const canvas = document.createElement("canvas");
  canvas.width = out;
  canvas.height = out;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("This photo couldn't be opened.");
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, x, y, side, side, 0, 0, out, out);
  if ("close" in img) img.close();
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.85));
  if (!blob) throw new Error("This photo couldn't be saved.");
  return blob;
};

const pathOf = (url: string | null) => {
  const marker = `/${PHOTO_BUCKET}/`;
  return url && url.includes(marker) ? decodeURIComponent(url.split(marker)[1].split("?")[0]) : null;
};

/** Uploads a person's new photo, saves its link, and removes their old photo file. Returns the link. */
export const savePhoto = async (personId: string, file: File, oldUrl: string | null) =>
  savePreparedPhoto(personId, await preparePhoto(file), oldUrl);

/** Same as savePhoto, for a photo that preparePhoto has already cropped and shrunk. */
export const savePreparedPhoto = async (personId: string, blob: Blob, oldUrl: string | null) => {
  const path = `${personId}/${Date.now()}.jpg`;
  const up = await database.storage.from(PHOTO_BUCKET).upload(path, blob, { contentType: "image/jpeg", cacheControl: "31536000" });
  if (up.error) throw up.error;
  const url = database.storage.from(PHOTO_BUCKET).getPublicUrl(path).data.publicUrl;
  const { error } = await database.from("s4_people").update({ photo_url: url }).eq("id", personId);
  if (error) {
    await database.storage.from(PHOTO_BUCKET).remove([path]);
    throw error;
  }
  const old = pathOf(oldUrl);
  if (old) await database.storage.from(PHOTO_BUCKET).remove([old]);
  return url;
};

/** Takes a person's photo off their profile and deletes the file. */
export const removePhoto = async (personId: string, oldUrl: string | null) => {
  const { error } = await database.from("s4_people").update({ photo_url: null }).eq("id", personId);
  if (error) throw error;
  const old = pathOf(oldUrl);
  if (old) await database.storage.from(PHOTO_BUCKET).remove([old]);
};
