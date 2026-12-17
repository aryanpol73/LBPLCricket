import { useNavigate } from "react-router-dom";
import { AuroraHeader } from "@/season4/components/s4/AuroraHeader";
import { MatchAlertsPanel } from "@/season4/components/s4/MatchAlerts";

/** Match alerts for everyone (browser or installed app), from the More menu. */
const Alerts = () => {
  const navigate = useNavigate();
  return (
    <div className="min-h-screen bg-background">
      <AuroraHeader title="Match alerts">
        <p className="text-lg text-white/90">Get a notification on this phone during LBPL matches.</p>
      </AuroraHeader>
      <div className="container mx-auto max-w-3xl px-4 pb-28">
        <MatchAlertsPanel onDone={() => navigate(-1)} />
      </div>
    </div>
  );
};

export default Alerts;
