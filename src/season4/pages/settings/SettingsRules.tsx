import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Trophy, Users, Target, Award, Circle } from "lucide-react";

/** Season 4 format, from the official "Tournament Format" PDF: each stage and what decides who goes through. */
const FORMAT_STAGES = [
  {
    name: "Stage 1",
    when: "Day 1 · 18 matches",
    points: [
      "18 teams in 6 groups of 3 (A to F). Last season's top 4 teams start Groups A to D, and a lucky draw fills the other places",
      "Each team plays the other 2 teams in its group",
      "All 18 teams are ranked in one points table. The top 12 go to the Super 12",
    ],
  },
  {
    name: "Super 12",
    when: "Day 2 · 12 matches",
    points: [
      "12 teams in 4 groups of 3 (1 to 4). A random draw gives each group one team ranked 1–4, one ranked 5–8 and one ranked 9–12",
      "Each team plays the other 2 teams in its group",
      "All 12 teams start from zero in one new points table. The top 4 go to the semi-finals",
    ],
  },
  {
    name: "Semi-finals and Final",
    when: "Day 2 · 3 matches",
    points: ["Semi-final 1: 1st v 4th in the Super 12 table", "Semi-final 2: 2nd v 3rd in the Super 12 table", "The two winners play the final"],
  },
];

/** The Season 4 rule book, shared by the app (Settings) and the website (/rules). */
export const RulesContent = () => (
  <div className="px-4 py-6 pb-32 space-y-6">
    
    {/* Tournament Format */}
    <section>
      <div className="flex items-center gap-2 mb-4">
        <Trophy size={22} className="text-s4-gold" />
        <h2 className="text-lg font-bold text-s4-lilac">Tournament Format</h2>
      </div>
      
      <div className="space-y-3">
        <div className="bg-white/5 rounded-xl p-4 border border-white/10">
          <p className="text-white font-semibold">LBPL Season 4 · Malkapur · 2–3 January 2027</p>
          <p className="text-s4-lilac/80 text-sm mt-1">18 teams · 33 matches. Groups only decide who plays whom. Tables are ranked by points, then net run rate (NRR).</p>
        </div>
        {FORMAT_STAGES.map((stage) => (
          <div key={stage.name} className="bg-white/5 rounded-xl p-4 border border-white/10">
            <h3 className="font-semibold text-white">{stage.name}</h3>
            <p className="text-s4-sky text-sm mb-3">{stage.when}</p>
            <ul className="space-y-1.5 text-s4-lilac/80 text-sm">
              {stage.points.map((point) => (
                <li key={point} className="flex items-start gap-2"><Circle size={6} className="mt-1.5 shrink-0 text-s4-lilac" />{point}</li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>

    {/* Team Composition */}
    <section>
      <div className="flex items-center gap-2 mb-4">
        <Users size={22} className="text-s4-lilac" />
        <h2 className="text-lg font-bold text-s4-lilac">Team Composition</h2>
      </div>
      
      <div className="bg-white/5 rounded-xl p-4 border border-white/10">
        <ul className="space-y-3 text-s4-lilac/80 text-sm">
          <li className="flex items-center gap-3">
            <span className="w-6 h-6 rounded-full bg-s4-mint/20 flex items-center justify-center text-s4-mint text-xs">✓</span>
            11 players per team on field
          </li>
          <li className="flex items-center gap-3">
            <span className="w-6 h-6 rounded-full bg-s4-mint/20 flex items-center justify-center text-s4-mint text-xs">✓</span>
            Maximum 2 players below 25 years allowed
          </li>
        </ul>
      </div>
    </section>

    {/* Match Rules */}
    <section>
      <div className="flex items-center gap-2 mb-4">
        <Target size={22} className="text-s4-lilac" />
        <h2 className="text-lg font-bold text-s4-lilac">Match Rules</h2>
      </div>
      
      <div className="space-y-3">
        <div className="bg-white/5 rounded-xl p-4 border border-white/10">
          <h3 className="font-semibold text-white mb-3">General Rules</h3>
          <ul className="space-y-1.5 text-s4-lilac/80 text-sm">
            <li className="flex items-start gap-2"><Circle size={6} className="mt-1.5 text-s4-lilac" />10 overs per innings (the referee can reduce it to 8 overs)</li>
            <li className="flex items-start gap-2"><Circle size={6} className="mt-1.5 text-s4-lilac" />No power play this season</li>
            <li className="flex items-start gap-2"><Circle size={6} className="mt-1.5 text-s4-lilac" />Tie = Super Over with international rules</li>
            <li className="flex items-start gap-2"><Circle size={6} className="mt-1.5 text-s4-lilac" />Each innings must finish within 23 minutes, or a 5-run penalty</li>
            <li className="flex items-start gap-2"><Circle size={6} className="mt-1.5 text-s4-lilac" />10+ minute delay = walkover to opponent</li>
            <li className="flex items-start gap-2"><Circle size={6} className="mt-1.5 text-s4-lilac" />Leaving the ground in protest = disqualification</li>
            <li className="flex items-start gap-2"><Circle size={6} className="mt-1.5 text-s4-lilac" />Wilson balls this season (cement pitch with turf carpet)</li>
          </ul>
        </div>

        <div className="bg-white/5 rounded-xl p-4 border border-white/10">
          <h3 className="font-semibold text-white mb-3">Batting Rules</h3>
          <ul className="space-y-1.5 text-s4-lilac/80 text-sm">
            <li className="flex items-start gap-2"><Circle size={6} className="mt-1.5 text-s4-lilac" />Plastic bats only</li>
            <li className="flex items-start gap-2"><Circle size={6} className="mt-1.5 text-s4-lilac" />No LBW (Leg Before Wicket)</li>
            <li className="flex items-start gap-2"><Circle size={6} className="mt-1.5 text-s4-lilac" />The last batter can't bat alone</li>
            <li className="flex items-start gap-2"><Circle size={6} className="mt-1.5 text-s4-lilac" />Batsmen change ends after every over</li>
            <li className="flex items-start gap-2"><Circle size={6} className="mt-1.5 text-s4-lilac" />A batter who retires without injury can bat again only at the end</li>
            <li className="flex items-start gap-2"><Circle size={6} className="mt-1.5 text-s4-lilac" />No runners allowed</li>
            <li className="flex items-start gap-2"><Circle size={6} className="mt-1.5 text-s4-lilac" />Ball hitting the base of the stumps = out (run-outs too)</li>
          </ul>
        </div>

        <div className="bg-white/5 rounded-xl p-4 border border-white/10">
          <h3 className="font-semibold text-white mb-3">Bowling Rules</h3>
          <ul className="space-y-1.5 text-s4-lilac/80 text-sm">
            <li className="flex items-start gap-2"><Circle size={6} className="mt-1.5 text-s4-lilac" />New ball for each innings; all overs from the same end</li>
            <li className="flex items-start gap-2"><Circle size={6} className="mt-1.5 text-s4-lilac" />Throw bowling only: no run-up or follow-through, both feet grounded</li>
            <li className="flex items-start gap-2"><Circle size={6} className="mt-1.5 text-s4-lilac" />Bowl from inside the 30" × 30" box (touching the line = no-ball)</li>
            <li className="flex items-start gap-2"><Circle size={6} className="mt-1.5 text-s4-lilac" />No round-arm or side-arm bowling (side-arm = no-ball)</li>
            <li className="flex items-start gap-2"><Circle size={6} className="mt-1.5 text-s4-lilac" />Tell the umpire over / around the wicket before each over, or it's a no-ball</li>
            <li className="flex items-start gap-2"><Circle size={6} className="mt-1.5 text-s4-lilac" />Max 2 overs per bowler. At least 6 bowlers in 10 overs (2-2-2-2-1-1), 5 in 8 overs (2-2-2-1-1)</li>
            <li className="flex items-start gap-2"><Circle size={6} className="mt-1.5 text-s4-lilac" />Bounces twice, lands outside the pitch line or full toss above the waist = no-ball</li>
            <li className="flex items-start gap-2"><Circle size={6} className="mt-1.5 text-s4-lilac" />One bouncer (above the shoulder) per over</li>
          </ul>
        </div>

        <div className="bg-white/5 rounded-xl p-4 border border-white/10">
          <h3 className="font-semibold text-white mb-3">Scoring</h3>
          <ul className="space-y-1.5 text-s4-lilac/80 text-sm">
            <li className="flex items-start gap-2"><Circle size={6} className="mt-1.5 text-s4-lilac" />6 runs: ball hits the front net (behind the bowler) without bouncing</li>
            <li className="flex items-start gap-2"><Circle size={6} className="mt-1.5 text-s4-lilac" />4 runs: ball bounces (ground, side net or top net) before the front net</li>
            <li className="flex items-start gap-2"><Circle size={6} className="mt-1.5 text-s4-lilac" />2 runs: ball hits the side net or back net behind the keeper without bouncing</li>
            <li className="flex items-start gap-2"><Circle size={6} className="mt-1.5 text-s4-lilac" />1 run: ball rolls out behind the keeper, goes out under a side or back net, or gets stuck in the nets after a bounce (ends change)</li>
            <li className="flex items-start gap-2"><Circle size={6} className="mt-1.5 text-s4-lilac" />Ball stuck in the top net = dead ball, bowled again</li>
            <li className="flex items-start gap-2"><Circle size={6} className="mt-1.5 text-s4-lilac" />Wide = 1 run. No-ball = 1 run + free hit (the free hit continues after a wide or no-ball)</li>
            <li className="flex items-start gap-2"><Circle size={6} className="mt-1.5 text-s4-lilac" />Byes, leg byes and overthrows as per international rules</li>
          </ul>
        </div>

        <div className="bg-white/5 rounded-xl p-4 border border-white/10">
          <h3 className="font-semibold text-white mb-3">Fielding & Umpires</h3>
          <ul className="space-y-1.5 text-s4-lilac/80 text-sm">
            <li className="flex items-start gap-2"><Circle size={6} className="mt-1.5 text-s4-lilac" />4 fielders allowed near the boundary; a wicketkeeper is a must</li>
            <li className="flex items-start gap-2"><Circle size={6} className="mt-1.5 text-s4-lilac" />Only direct catches count: no rebounds, nothing off the roof</li>
            <li className="flex items-start gap-2"><Circle size={6} className="mt-1.5 text-s4-lilac" />Touching a net after taking the catch: still out, no runs</li>
            <li className="flex items-start gap-2"><Circle size={6} className="mt-1.5 text-s4-lilac" />Umpire's decision is final; no video reviews</li>
            <li className="flex items-start gap-2"><Circle size={6} className="mt-1.5 text-s4-lilac" />Only the captain may object. Long arguments = 5-run penalty or disqualification</li>
          </ul>
        </div>
      </div>
    </section>

    {/* Ground Specifications */}
    <section>
      <div className="flex items-center gap-2 mb-4">
        <Award size={22} className="text-s4-gold" />
        <h2 className="text-lg font-bold text-s4-lilac">Ground Specifications</h2>
      </div>
      
      <div className="bg-white/5 rounded-xl p-4 border border-white/10">
        <div className="grid grid-cols-3 gap-4 text-center">
          <div>
            <p className="text-2xl font-bold text-s4-lilac mb-1">110 ft</p>
            <p className="text-xs text-muted-foreground">Length (Long End)</p>
          </div>
          <div>
            <p className="text-2xl font-bold text-s4-lilac mb-1">65 ft</p>
            <p className="text-xs text-muted-foreground">Width (Short End)</p>
          </div>
          <div>
            <p className="text-2xl font-bold text-s4-lilac mb-1">30 ft</p>
            <p className="text-xs text-muted-foreground">Top Net Height</p>
          </div>
        </div>
      </div>
    </section>

    {/* Points System */}
    <section>
      <div className="flex items-center gap-2 mb-4">
        <Trophy size={22} className="text-s4-gold" />
        <h2 className="text-lg font-bold text-s4-lilac">Points System</h2>
      </div>
      
      <div className="bg-white/5 rounded-xl p-4 border border-white/10">
        <div className="grid grid-cols-2 gap-4 text-center">
          <div className="bg-s4-mint/10 rounded-lg p-3">
            <p className="text-2xl font-bold text-s4-mint mb-1">2</p>
            <p className="text-xs text-muted-foreground">Win</p>
          </div>
          <div className="bg-s4-coral/10 rounded-lg p-3">
            <p className="text-2xl font-bold text-s4-coral mb-1">0</p>
            <p className="text-xs text-muted-foreground">Loss</p>
          </div>
        </div>
        <p className="mt-3 text-center text-sm text-s4-lilac/80">A tie is decided by a Super Over.</p>
      </div>
    </section>

  </div>
);

const SettingsRules = () => {
  const navigate = useNavigate();

  useEffect(() => {
    const isPwa =
      window.matchMedia("(display-mode: standalone)").matches ||
      window.matchMedia("(display-mode: fullscreen)").matches ||
      (navigator as any).standalone === true ||
      new URLSearchParams(window.location.search).get("pwa") === "1";

    if (!isPwa) {
      navigate("/", { replace: true });
    }
  }, [navigate]);

  return (
    <div
      className="min-h-screen"
      style={{
        background: "var(--s4-page-glow)",
        animation: "slideInRight 0.3s ease-out forwards",
      }}
    >
      {/* Header */}
      <div className="sticky top-0 z-50 s4-aurora-bar">
        <div className="flex items-center gap-4 px-4 py-4">
          <button
            onClick={() => navigate(-1)}
            className="p-2 rounded-full hover:bg-white/10 transition-colors"
          >
            <ArrowLeft size={24} className="text-white" />
          </button>
          <h1 className="text-xl font-bold text-white">Rules & Regulations</h1>
        </div>
      </div>

      <RulesContent />

      <style>{`
        @keyframes slideInRight {
          from {
            opacity: 0;
            transform: translateX(20px);
          }
          to {
            opacity: 1;
            transform: translateX(0);
          }
        }
      `}</style>
    </div>
  );
};

export default SettingsRules;
