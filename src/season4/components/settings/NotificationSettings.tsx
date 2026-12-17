import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { MatchAlertsPanel } from "@/season4/components/s4/MatchAlerts";

/** Settings > Notifications: the same match alerts screen as More > Match alerts. */
const NotificationSettings = () => {
  const navigate = useNavigate();

  // Settings pages are for the installed app
  useEffect(() => {
    const isPwa =
      window.matchMedia("(display-mode: standalone)").matches ||
      window.matchMedia("(display-mode: fullscreen)").matches ||
      (navigator as Navigator & { standalone?: boolean }).standalone === true ||
      new URLSearchParams(window.location.search).get("pwa") === "1";
    if (!isPwa) navigate("/", { replace: true });
  }, [navigate]);

  return (
    <div className="min-h-screen" style={{ background: "var(--s4-page-glow)", animation: "slideInRight 0.3s ease-out forwards" }}>
      <div className="sticky top-0 z-50 s4-aurora-bar">
        <div className="flex items-center gap-4 px-4 py-4">
          <button onClick={() => navigate(-1)} className="rounded-full p-2 transition-colors hover:bg-white/10" aria-label="Back">
            <ArrowLeft size={24} className="text-white" />
          </button>
          <h1 className="text-xl font-bold text-white">Match alerts</h1>
        </div>
      </div>
      <div className="space-y-4 px-4 py-6 pb-24">
        <p className="text-lg text-s4-lilac">Get a notification on this phone during LBPL matches.</p>
        <MatchAlertsPanel />
      </div>
    </div>
  );
};

export default NotificationSettings;
