import { useState } from "react";
import { cn } from "@/lib/utils";

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");

/** A player's round photo, or their initials when there is no photo (or it fails to load). */
export const PlayerAvatar = ({ name, photoUrl, className, textClassName }: { name: string; photoUrl?: string | null; className?: string; textClassName?: string }) => {
  const [failed, setFailed] = useState<string | null>(null);
  const showPhoto = !!photoUrl && failed !== photoUrl;
  return (
    <span className={cn("flex shrink-0 items-center justify-center overflow-hidden rounded-full", className)} aria-hidden="true">
      {showPhoto ? (
        <img src={photoUrl} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover" onError={() => setFailed(photoUrl)} />
      ) : (
        <span className={textClassName}>{initials(name)}</span>
      )}
    </span>
  );
};
