import { Trophy } from "lucide-react";
import { Navigation } from "@/season4/components/Navigation";
import { MatchResultsTable } from "@/season4/components/MatchResultsTable";

const Results = () => {
  return (
    <div className="min-h-screen s4-page-glow pt-16">
      <Navigation />

      <div className="container mx-auto max-w-3xl px-4 py-8">
        <div className="mb-6 flex items-center gap-3">
          <div className="rounded-xl border border-s4-violet/40 bg-s4-violet/15 p-2">
            <Trophy className="text-s4-sky" size={28} />
          </div>
          <div>
            <h1 className="text-3xl font-bold text-white md:text-4xl">Match Results</h1>
            <p className="text-sm text-s4-sky">Every finished match, stage by stage</p>
          </div>
        </div>

        <MatchResultsTable grouped />
      </div>
    </div>
  );
};

export default Results;
