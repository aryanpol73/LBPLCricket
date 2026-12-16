import { Trophy, Crown } from "lucide-react";
import { Navigation } from "@/season4/components/Navigation";
import { MatchResultsTable } from "@/season4/components/MatchResultsTable";
const Results = () => {
  return (
    <div className="min-h-screen s4-page-glow pt-16">
      <Navigation />

      <div className="container mx-auto px-4 py-8">
        {/* Premium Header */}
        <div className="flex items-center justify-center gap-3 mb-8">
          <Trophy className="text-s4-gold" size={40} strokeWidth={2.5} />
          <h1 className="text-5xl font-bold s4-heading">
            Match Results
          </h1>
          <Crown className="text-s4-gold" size={40} strokeWidth={2.5} />
        </div>

        {/* Premium Golden Background Container */}
        <div className="relative s4-card rounded-3xl p-8 shadow-premium">
          {/* Subtle inner glow */}
          <div className="absolute inset-0 rounded-3xl bg-gradient-to-br from-s4-royal/10 via-transparent to-s4-ruby/5 pointer-events-none" />
          <div className="relative">
            <MatchResultsTable grouped />
          </div>
        </div>
      </div>
    </div>
  );
};

export default Results;