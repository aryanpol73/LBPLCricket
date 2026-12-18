import { cn } from "@/lib/utils";
import { PlayerAvatar } from "@/season4/components/s4/PlayerAvatar";
import { OwnerName } from "@/season4/components/s4/OwnerBadge";
import { PODIUM, rowColour, rowGlow } from "@/season4/lib/statsGlow";

/** One player on a Season 4 leaderboard (batting, bowling, fielding or MVP). */
export type LeaderEntry = {
  key: string;
  rank: number;
  name: string;
  team: string;
  value: number | string;
  label: string;
  /** Small line under the team in a list row, e.g. "Mat 1 · Avg 33.0 · SR 194.1". */
  detail?: string;
  /** Short line under the number on a podium card, e.g. "SR 194.1". */
  podiumDetail?: string;
  photoUrl?: string | null;
  onClick: () => void;
};

/** A list row: dark card with the aurora colour glowing in from the left. All rows are the same size. */
export const LeaderRow = ({ entry, colour }: { entry: LeaderEntry; colour: string }) => (
  <button
    type="button"
    onClick={entry.onClick}
    className="flex w-full items-center gap-3 rounded-2xl px-3.5 py-3 text-left text-white transition-transform duration-150 hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
    style={{ background: rowGlow(colour), border: `1px solid ${colour}55` }}
  >
    <span className="w-7 shrink-0 text-center text-lg font-extrabold">{entry.rank}</span>
    <PlayerAvatar
      name={entry.name}
      photoUrl={entry.photoUrl}
      className="h-11 w-11 bg-[#0D0B2A]/45"
      textClassName="text-[15px] font-extrabold text-white"
    />
    <span className="min-w-0 flex-1">
      <span className="block truncate text-base font-semibold">
        <OwnerName name={entry.name} />
      </span>
      <span className="block truncate text-[13px] text-white/90">{entry.team}</span>
      {entry.detail && <span className="block truncate text-xs text-white/85">{entry.detail}</span>}
    </span>
    <span className="shrink-0 text-right">
      <span className="block font-score text-2xl font-black leading-none">{entry.value}</span>
      <span className="mt-1 block text-[11px] text-white/85">{entry.label}</span>
    </span>
  </button>
);

/** The list under the podium. Colours flow violet → ruby (or blue → ruby when there is no podium). */
export const LeaderList = ({ entries, fromBlue = false }: { entries: LeaderEntry[]; fromBlue?: boolean }) => (
  <div className="space-y-2.5">
    {entries.map((e, i) => (
      <LeaderRow key={e.key} entry={e} colour={rowColour(i, entries.length, fromBlue ? 0 : 0.5)} />
    ))}
  </div>
);

const PodiumCard = ({ entry, place }: { entry: LeaderEntry; place: 1 | 2 | 3 }) => {
  const style = PODIUM[place];
  const first = place === 1;
  return (
    <button
      type="button"
      onClick={entry.onClick}
      className={cn(
        "flex w-full flex-col items-center rounded-2xl px-1.5 pb-3 text-center text-white transition-transform duration-150 hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70",
        first ? "pt-4" : "pt-3",
      )}
      style={{ background: style.background, border: `1.5px solid ${style.border}` }}
    >
      <span
        className="flex h-8 w-8 items-center justify-center rounded-full text-[15px] font-black text-white"
        style={{ background: style.badge }}
      >
        {place}
      </span>
      <PlayerAvatar
        name={entry.name}
        photoUrl={entry.photoUrl}
        className={cn("mt-2 border-2 border-white/55 bg-[#2A1F63]", first ? "h-[72px] w-[72px]" : "h-14 w-14")}
        textClassName={cn("font-extrabold text-white", first ? "text-2xl" : "text-lg")}
      />
      <span className="mt-2 line-clamp-2 text-sm font-bold leading-tight sm:text-base">
        <OwnerName name={entry.name} />
      </span>
      <span className="mt-0.5 line-clamp-1 text-[11px] text-white/90 sm:text-xs">{entry.team}</span>
      <span className={cn("mt-1.5 font-score font-black leading-none", first ? "text-4xl" : "text-3xl")}>{entry.value}</span>
      <span className="mt-1 text-[11px] font-medium text-white sm:text-xs">{entry.label}</span>
      {entry.podiumDetail && (
        <span className="mt-0.5 whitespace-nowrap text-[11px] font-medium text-white/90 sm:text-xs">{entry.podiumDetail}</span>
      )}
    </button>
  );
};

/** Top 3 as podium cards in the order 2 · 1 · 3. No. 1 is the tallest. */
export const Podium = ({ entries }: { entries: LeaderEntry[] }) => {
  const [first, second, third] = entries;
  if (!first) return null;
  return (
    <div className="mb-5 grid grid-cols-3 items-end gap-2 sm:gap-3">
      <div>{second && <PodiumCard entry={second} place={2} />}</div>
      <div>
        <PodiumCard entry={first} place={1} />
      </div>
      <div>{third && <PodiumCard entry={third} place={3} />}</div>
    </div>
  );
};

/** Small heading between the podium and the list. */
export const ListHeading = ({ left, right }: { left: string; right: string }) => (
  <div className="mb-2 flex justify-between px-1 text-xs font-bold uppercase tracking-[0.1em] text-s4-sky">
    <span>{left}</span>
    <span>{right}</span>
  </div>
);
