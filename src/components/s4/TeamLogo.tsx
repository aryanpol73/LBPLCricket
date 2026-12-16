import { useState } from "react";
import { cn } from "@/lib/utils";

interface TeamLogoProps {
  name: string;
  src?: string | null;
  size?: number;
  className?: string;
}

/** Round team crest with a lettered fallback, fixed size so nothing shifts while it loads. */
export const TeamLogo = ({ name, src, size = 40, className }: TeamLogoProps) => {
  const [failed, setFailed] = useState(false);
  const initials = name === "TBD" ? "?" : name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");

  return (
    <span
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-s4-raised ring-1 ring-white/15",
        className,
      )}
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      {src && !failed ? (
        <img
          src={src}
          alt=""
          width={size}
          height={size}
          loading="lazy"
          decoding="async"
          onError={() => setFailed(true)}
          className="h-full w-full object-cover"
        />
      ) : (
        <span className="text-xs font-bold text-s4-lilac">{initials || "?"}</span>
      )}
    </span>
  );
};
