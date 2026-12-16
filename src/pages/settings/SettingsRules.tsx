import { useEffect } from "react";
import { ACTIVE_YEAR } from "@/config/season";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Trophy, Users, Target, Award, Circle } from "lucide-react";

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

      {/* Content */}
      <div className="px-4 py-6 pb-32 space-y-6">
        
        {/* Tournament Format */}
        <section>
          <div className="flex items-center gap-2 mb-4">
            <Trophy size={22} className="text-s4-gold" />
            <h2 className="text-lg font-bold text-s4-lilac">Tournament Format</h2>
          </div>
          
          {/* Season 4 rulebook, section A: the format is not published yet */}
          {ACTIVE_YEAR === 2026 ? (
            <div className="space-y-3">
              <div className="bg-white/5 rounded-xl p-4 border border-white/10">
                <div className="flex items-center gap-3 mb-3">
                  <span className="w-8 h-8 rounded-full bg-s4-lilac/15 flex items-center justify-center text-s4-lilac font-bold text-sm">1</span>
                  <h3 className="font-semibold text-white">League 1</h3>
                </div>
                <ul className="space-y-1.5 text-s4-lilac/80 text-sm pl-11">
                  <li className="flex items-start gap-2"><Circle size={6} className="mt-1.5 text-s4-lilac" />18 Teams divided into 6 groups</li>
                  <li className="flex items-start gap-2"><Circle size={6} className="mt-1.5 text-s4-lilac" />3 teams per group</li>
                  <li className="flex items-start gap-2"><Circle size={6} className="mt-1.5 text-s4-lilac" />Each team plays 2 matches</li>
                  <li className="flex items-start gap-2"><Circle size={6} className="mt-1.5 text-s4-lilac" />Top 2 from each group advance</li>
                </ul>
              </div>

              <div className="bg-white/5 rounded-xl p-4 border border-white/10">
                <div className="flex items-center gap-3 mb-3">
                  <span className="w-8 h-8 rounded-full bg-s4-lilac/15 flex items-center justify-center text-s4-lilac font-bold text-sm">2</span>
                  <h3 className="font-semibold text-white">League 2</h3>
                </div>
                <ul className="space-y-1.5 text-s4-lilac/80 text-sm pl-11">
                  <li className="flex items-start gap-2"><Circle size={6} className="mt-1.5 text-s4-lilac" />Top 12 teams compete</li>
                  <li className="flex items-start gap-2"><Circle size={6} className="mt-1.5 text-s4-lilac" />4 groups of 3 teams</li>
                  <li className="flex items-start gap-2"><Circle size={6} className="mt-1.5 text-s4-lilac" />2 matches per team</li>
                  <li className="flex items-start gap-2"><Circle size={6} className="mt-1.5 text-s4-lilac" />Top team per group qualifies</li>
                </ul>
              </div>

              <div className="bg-white/5 rounded-xl p-4 border border-white/10">
                <div className="flex items-center gap-3 mb-3">
                  <span className="w-8 h-8 rounded-full bg-s4-lilac/15 flex items-center justify-center text-s4-lilac font-bold text-sm">SF</span>
                  <h3 className="font-semibold text-white">Semi Finals</h3>
                </div>
                <ul className="space-y-1.5 text-s4-lilac/80 text-sm pl-11">
                  <li className="flex items-start gap-2"><Circle size={6} className="mt-1.5 text-s4-lilac" />Top 4 teams compete</li>
                  <li className="flex items-start gap-2"><Circle size={6} className="mt-1.5 text-s4-lilac" />2 groups of 2 teams</li>
                  <li className="flex items-start gap-2"><Circle size={6} className="mt-1.5 text-s4-lilac" />Single knockout match</li>
                  <li className="flex items-start gap-2"><Circle size={6} className="mt-1.5 text-s4-lilac" />Winners advance to final</li>
                </ul>
              </div>

              <div className="bg-gradient-to-br from-s4-gold/20 to-s4-gold/5 rounded-xl p-4 border border-s4-gold/30">
                <div className="flex items-center gap-3 mb-3">
                  <span className="w-8 h-8 rounded-full bg-s4-gold flex items-center justify-center">
                    <Trophy size={16} className="text-s4-ground" />
                  </span>
                  <h3 className="font-semibold text-s4-gold">Grand Final</h3>
                </div>
                <ul className="space-y-1.5 text-s4-lilac/80 text-sm pl-11">
                  <li className="flex items-start gap-2"><Circle size={6} className="mt-1.5 text-s4-lilac" />2 teams battle</li>
                  <li className="flex items-start gap-2"><Circle size={6} className="mt-1.5 text-s4-lilac" />Winner takes all</li>
                  <li className="flex items-start gap-2"><Circle size={6} className="mt-1.5 text-s4-lilac" />Champion crowned</li>
                </ul>
              </div>
            </div>
          ) : (
            <div className="bg-white/5 rounded-xl p-4 border border-white/10">
              <p className="text-white font-semibold">LBPL Season 4 · Malkapur · 2–3 January 2027 · 18 teams</p>
              <p className="text-s4-lilac/80 text-sm mt-1">The tournament format will be announced in the coming days.</p>
            </div>
          )}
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
                <li className="flex items-start gap-2"><Circle size={6} className="mt-1.5 text-s4-lilac" />10 overs per innings (can be reduced to 8 overs)</li>
                <li className="flex items-start gap-2"><Circle size={6} className="mt-1.5 text-s4-lilac" />No Last Man Batting allowed</li>
                <li className="flex items-start gap-2"><Circle size={6} className="mt-1.5 text-s4-lilac" />Tie in league matches = 1 point each (no Super Over)</li>
                <li className="flex items-start gap-2"><Circle size={6} className="mt-1.5 text-s4-lilac" />Tie in Semi/Finals = Super Over with international rules</li>
                <li className="flex items-start gap-2"><Circle size={6} className="mt-1.5 text-s4-lilac" />10+ minute delay = walkover to opponent</li>
              </ul>
            </div>

            <div className="bg-white/5 rounded-xl p-4 border border-white/10">
              <h3 className="font-semibold text-white mb-3">Batting Rules</h3>
              <ul className="space-y-1.5 text-s4-lilac/80 text-sm">
                <li className="flex items-start gap-2"><Circle size={6} className="mt-1.5 text-s4-lilac" />Plastic/Wooden bats permitted</li>
                <li className="flex items-start gap-2"><Circle size={6} className="mt-1.5 text-s4-lilac" />No LBW (Leg Before Wicket)</li>
                <li className="flex items-start gap-2"><Circle size={6} className="mt-1.5 text-s4-lilac" />No Last Batsman batting</li>
                <li className="flex items-start gap-2"><Circle size={6} className="mt-1.5 text-s4-lilac" />Batsmen interchange after every over</li>
                <li className="flex items-start gap-2"><Circle size={6} className="mt-1.5 text-s4-lilac" />Retired batsmen can only bat at end</li>
                <li className="flex items-start gap-2"><Circle size={6} className="mt-1.5 text-s4-lilac" />No Runners allowed</li>
              </ul>
            </div>

            <div className="bg-white/5 rounded-xl p-4 border border-white/10">
              <h3 className="font-semibold text-white mb-3">Bowling Rules</h3>
              <ul className="space-y-1.5 text-s4-lilac/80 text-sm">
                <li className="flex items-start gap-2"><Circle size={6} className="mt-1.5 text-s4-lilac" />New ball for each innings</li>
                <li className="flex items-start gap-2"><Circle size={6} className="mt-1.5 text-s4-lilac" />Bowling from one end only</li>
                <li className="flex items-start gap-2"><Circle size={6} className="mt-1.5 text-s4-lilac" />Only throw bowling allowed (no run-up)</li>
                <li className="flex items-start gap-2"><Circle size={6} className="mt-1.5 text-s4-lilac" />Must bowl from within 30"x30" box</li>
                <li className="flex items-start gap-2"><Circle size={6} className="mt-1.5 text-s4-lilac" />Both feet must be grounded at delivery</li>
                <li className="flex items-start gap-2"><Circle size={6} className="mt-1.5 text-s4-lilac" />No round-arm or shoulder swing allowed</li>
              </ul>
            </div>

            <div className="bg-white/5 rounded-xl p-4 border border-white/10">
              <h3 className="font-semibold text-white mb-3">Scoring</h3>
              <ul className="space-y-1.5 text-s4-lilac/80 text-sm">
                <li className="flex items-start gap-2"><Circle size={6} className="mt-1.5 text-s4-lilac" />Standard cricket scoring applies</li>
                <li className="flex items-start gap-2"><Circle size={6} className="mt-1.5 text-s4-lilac" />6 runs for clearing boundary</li>
                <li className="flex items-start gap-2"><Circle size={6} className="mt-1.5 text-s4-lilac" />4 runs for touching boundary</li>
                <li className="flex items-start gap-2"><Circle size={6} className="mt-1.5 text-s4-lilac" />No-ball/Wide = 1 extra run + free hit</li>
                <li className="flex items-start gap-2"><Circle size={6} className="mt-1.5 text-s4-lilac" />Extras count towards team total</li>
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
                <p className="text-2xl font-bold text-s4-lilac mb-1">145 ft</p>
                <p className="text-xs text-muted-foreground">Length (Long End)</p>
              </div>
              <div>
                <p className="text-2xl font-bold text-s4-lilac mb-1">120 ft</p>
                <p className="text-xs text-muted-foreground">Width (Short End)</p>
              </div>
              <div>
                <p className="text-2xl font-bold text-s4-lilac mb-1">35 ft</p>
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
            <div className="grid grid-cols-3 gap-4 text-center">
              <div className="bg-s4-mint/10 rounded-lg p-3">
                <p className="text-2xl font-bold text-s4-mint mb-1">2</p>
                <p className="text-xs text-muted-foreground">Win</p>
              </div>
              <div className="bg-s4-violet/15 rounded-lg p-3">
                <p className="text-2xl font-bold text-s4-lilac mb-1">1</p>
                <p className="text-xs text-muted-foreground">Tie</p>
              </div>
              <div className="bg-s4-coral/10 rounded-lg p-3">
                <p className="text-2xl font-bold text-s4-coral mb-1">0</p>
                <p className="text-xs text-muted-foreground">Loss</p>
              </div>
            </div>
          </div>
        </section>

      </div>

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
