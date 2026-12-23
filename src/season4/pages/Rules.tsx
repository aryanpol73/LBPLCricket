import { AuroraHeader } from "@/season4/components/s4/AuroraHeader";
import { RulesContent } from "@/season4/pages/settings/SettingsRules";

/** The Season 4 rules on the website. The installed app shows the same rules in Settings. */
const Rules = () => (
  <div className="min-h-screen bg-background">
    <AuroraHeader title="Rules">
      <p className="text-lg text-white/90">LBPL Season 4 rules and regulations.</p>
    </AuroraHeader>
    <div className="mx-auto max-w-3xl [&_.text-sm]:text-base [&_.text-xs]:text-sm">
      <RulesContent />
    </div>
  </div>
);

export default Rules;
