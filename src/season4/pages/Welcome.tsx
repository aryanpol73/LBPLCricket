import { useNavigate } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import season4Logo from "@/season4/assets/lbpl-season4-logo.webp";
import { ACTIVE_YEAR, keepActiveSeason, setSeasonYear } from "@/season4/config/season";

/**
 * Season 4 "Halo Stage" welcome screen.
 * A soft top-down beam lights the S4 logo floating over a glowing violet halo.
 */
interface WelcomeProps {
  /** Called when the fan leaves the welcome screen */
  onDone?: () => void;
}

const Welcome = ({ onDone }: WelcomeProps) => {
  const navigate = useNavigate();

  const enterSeason4 = () => {
    onDone?.();
    if (ACTIVE_YEAR !== 2027) setSeasonYear(2027, "/");
    else {
      keepActiveSeason();
      navigate("/", { replace: true });
    }
  };

  // Opens the app in the Season 3 (2026) archive; the top-bar switch goes back to 2027
  const reliveSeason3 = () => {
    onDone?.();
    setSeasonYear(2026, "/");
  };

  return (
    <main className="s4-welcome relative isolate flex min-h-[100dvh] w-full flex-col overflow-hidden bg-s4-ground text-white">
      {/* ---------- Stage lighting (decorative) ---------- */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
        {/* Stadium haze */}
        <div className="absolute inset-0 bg-[radial-gradient(120%_60%_at_50%_0%,rgba(45,85,255,0.28),transparent_60%),radial-gradient(90%_45%_at_50%_100%,rgba(138,63,224,0.22),transparent_70%)]" />
        {/* Crowd glow band behind the halo */}
        <div className="absolute inset-x-0 top-[42%] h-[30%] bg-[radial-gradient(60%_50%_at_50%_50%,rgba(220,207,255,0.07),transparent_70%)]" />
        {/* Top-down beam */}
        <div className="s4-welcome-beam absolute left-1/2 top-0 h-[62%] w-[min(92vw,640px)] -translate-x-1/2" />
        {/* Side floodlights */}
        <div className="absolute left-[8%] top-[17%] h-10 w-10 rounded-full bg-white/50 blur-xl" />
        <div className="absolute right-[8%] top-[17%] h-10 w-10 rounded-full bg-white/50 blur-xl" />
      </div>

      <div className="mx-auto flex w-full max-w-[520px] flex-1 flex-col items-center px-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-[max(3rem,env(safe-area-inset-top))] text-center md:max-w-[560px] md:pt-16">
        <p
          className="animate-fade-in-down whitespace-nowrap text-[11px] font-bold uppercase tracking-[0.3em] text-s4-lilac min-[360px]:text-[13px] min-[360px]:tracking-[0.42em] sm:text-sm"
          style={{ animationFillMode: "both" }}
        >
          LBPL Cricket Presents
        </p>

        {/* ---------- Logo on the halo ---------- */}
        <div className="relative mt-8 w-full max-w-[440px] sm:mt-10 [@media(max-height:700px)]:mt-5">
          <div className="s4-welcome-logo relative z-10 mx-auto w-[90%]">
            <img
              src={season4Logo}
              alt="LBPL Season 4, Malkapur 2027 official logo"
              width={900}
              height={687}
              decoding="async"
              {...{ fetchpriority: "high" }}
              className="block h-auto w-full select-none drop-shadow-[0_18px_30px_rgba(0,0,0,0.55)]"
              draggable={false}
            />
          </div>
          {/* Halo ring */}
          <div aria-hidden="true" className="s4-welcome-halo relative z-0 mx-auto -mt-[7%] aspect-[4/1] w-[90%] rounded-[50%]" />
        </div>

        {/* ---------- Title block ---------- */}
        <div className="mt-8 flex flex-col items-center sm:mt-10 [@media(max-height:700px)]:mt-5">
          <p
            className="animate-fade-in-up whitespace-nowrap bg-gradient-to-r from-s4-sky via-s4-lilac to-s4-blush bg-clip-text text-[12px] font-extrabold uppercase tracking-[0.3em] text-transparent min-[360px]:text-[13px] min-[360px]:tracking-[0.38em] sm:text-base"
            style={{ animationDelay: "0.35s", animationFillMode: "both" }}
          >
            A New Season Begins
          </p>
          <h1
            className="animate-fade-in-up mt-3 font-display text-[clamp(2.75rem,13vw,4.5rem)] font-extrabold leading-none tracking-tight text-white"
            style={{ animationDelay: "0.45s", animationFillMode: "both" }}
          >
            Season 4
          </h1>
          <p
            className="animate-fade-in-up mt-3 text-xl text-white/90 sm:text-2xl"
            style={{ animationDelay: "0.55s", animationFillMode: "both" }}
          >
            2–3 January 2027
          </p>
        </div>

        {/* ---------- Actions ---------- */}
        <div
          className="animate-fade-in-up mt-auto flex w-full flex-col gap-4 pt-10 [@media(max-height:700px)]:pt-6"
          style={{ animationDelay: "0.7s", animationFillMode: "both" }}
        >
          <button
            type="button"
            onClick={enterSeason4}
            className="s4-btn bg-[length:100%_100%] group flex min-h-[60px] w-full items-center justify-center gap-2 rounded-2xl border border-s4-lilac/60 px-6 text-lg font-bold shadow-[0_14px_40px_-10px_rgba(224,35,78,0.55)] transition-transform duration-200 hover:scale-[1.02] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-s4-lilac focus-visible:ring-offset-2 focus-visible:ring-offset-s4-ground sm:text-xl"
          >
            Enter Season 4
            <ArrowRight className="h-5 w-5 transition-transform duration-200 group-hover:translate-x-1" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={reliveSeason3}
            className="flex min-h-[56px] w-full items-center justify-center rounded-2xl border-2 border-s4-gold/90 bg-s4-ground/60 px-6 text-lg font-bold text-s4-gold transition-colors duration-200 hover:bg-s4-gold/10 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-s4-gold focus-visible:ring-offset-2 focus-visible:ring-offset-s4-ground sm:text-xl"
          >
            Relive Season 3
          </button>
        </div>
      </div>
    </main>
  );
};

export default Welcome;
