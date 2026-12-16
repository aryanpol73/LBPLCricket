// Force clean rebuild - React initialization fix
import { useState, useEffect } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate, useLocation } from "react-router-dom";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { ThemeProvider } from "next-themes";
import { ScrollToTop } from "@/components/ScrollToTop";
import Footer from "@/components/Footer";
import PwaBottomNav from "@/components/PwaBottomNav";
import PwaInstallPrompt from "@/components/PwaInstallPrompt";
import AppRatingDialog from "@/components/AppRatingDialog";
import ErrorBoundary from "@/components/ErrorBoundary";
import Index from "./pages/Index";
import Welcome from "./pages/Welcome";
import { shouldShowWelcomeOnOpen, useLastActive } from "./hooks/useLastActive";
import Matches from "./pages/Matches";
import Results from "./pages/Results";
import PointsTable from "./pages/PointsTable";
import Teams from "./pages/Teams";
import Stats from "./pages/Stats";
import Gallery from "./pages/Gallery";
import Admin from "./pages/Admin";
import Auth from "./pages/Auth";
import AuthCallback from "./pages/AuthCallback";
import Community from "./pages/Community";
import { FEATURES } from "@/config/features";
import Sponsors from "./pages/Sponsors";
import NotFound from "./pages/NotFound";
import SettingsHome from "./pages/settings/SettingsHome";
import SettingsAbout from "./pages/settings/SettingsAbout";
import SettingsRules from "./pages/settings/SettingsRules";
import SettingsDeveloper from "./pages/settings/SettingsDeveloper";
import SettingsHelp from "./pages/settings/SettingsHelp";
import SettingsFavoriteTeam from "./pages/settings/SettingsFavoriteTeam";
import AppearanceSettings from "./components/settings/AppearanceSettings";
import NotificationSettings from "./components/settings/NotificationSettings";
import LiveScoreWidget from "./pages/widget/LiveScoreWidget";

const queryClient = new QueryClient();

// Auto rating prompt logic
const useAutoRatingPrompt = () => {
  const [showRating, setShowRating] = useState(false);

  useEffect(() => {
    // Don't show if already rated
    if (localStorage.getItem("lbpl_app_rated") === "true") return;

    // Check dismissal cooldown (7 days)
    const dismissedAt = localStorage.getItem("lbpl_rating_dismissed");
    if (dismissedAt) {
      const daysSinceDismissed = (Date.now() - parseInt(dismissedAt)) / (1000 * 60 * 60 * 24);
      if (daysSinceDismissed < 7) return;
    }

    // Track session count
    const sessionCount = parseInt(localStorage.getItem("lbpl_session_count") || "0") + 1;
    localStorage.setItem("lbpl_session_count", sessionCount.toString());

    // Show prompt after 5 sessions with a delay
    if (sessionCount >= 5) {
      const timer = setTimeout(() => {
        setShowRating(true);
      }, 15000); // 15 seconds after app load
      return () => clearTimeout(timer);
    }
  }, []);

  const handleClose = () => {
    setShowRating(false);
    // Set dismissal timestamp if not rated
    if (localStorage.getItem("lbpl_app_rated") !== "true") {
      localStorage.setItem("lbpl_rating_dismissed", Date.now().toString());
    }
  };

  return { showRating, handleClose };
};

const AppContent = () => {
  const { showRating, handleClose } = useAutoRatingPrompt();
  const location = useLocation();

  // Season 4 welcome: shown every time the app is opened on the home page,
  // unless it was used less than 5 minutes ago. /welcome shows it any time (for testing).
  // Shown on its own, without the app's nav bar and footer.
  const [introPending, setIntroPending] = useState(
    () => location.pathname === "/" && shouldShowWelcomeOnOpen(),
  );
  useLastActive();
  const showWelcome = location.pathname === "/welcome" || (location.pathname === "/" && introPending);
  if (showWelcome) return <Welcome onDone={() => setIntroPending(false)} />;

  return (
    <>
      <div className="min-h-screen flex flex-col">
        <div className="flex-1">
          <Routes>
            <Route path="/" element={<Index />} />
            <Route path="/matches" element={<Matches />} />
            <Route path="/results" element={<Results />} />
            <Route path="/points-table" element={<PointsTable />} />
            <Route path="/teams" element={<Teams />} />
            <Route path="/stats" element={<Stats />} />
            <Route path="/gallery" element={<Gallery />} />
            <Route
              path="/community"
              element={FEATURES.community ? <Community /> : <Navigate to="/" replace />}
            />
            <Route path="/sponsors" element={<Sponsors />} />
            <Route path="/auth" element={<Auth />} />
            <Route path="/auth/callback" element={<AuthCallback />} />
            <Route path="/admin" element={<ProtectedRoute><Admin /></ProtectedRoute>} />
            <Route path="/settings" element={<SettingsHome />} />
            <Route path="/settings/about" element={<SettingsAbout />} />
            <Route path="/settings/rules" element={<SettingsRules />} />
            <Route path="/settings/developer" element={<SettingsDeveloper />} />
            <Route path="/settings/appearance" element={<AppearanceSettings />} />
            <Route path="/settings/notifications" element={<NotificationSettings />} />
            <Route path="/settings/help" element={<SettingsHelp />} />
            <Route path="/settings/favorite-team" element={<SettingsFavoriteTeam />} />
            <Route path="/widget/live" element={<LiveScoreWidget />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </div>
        <Footer />
        <PwaInstallPrompt />
        <PwaBottomNav />
      </div>
      <AppRatingDialog open={showRating} onClose={handleClose} />
    </>
  );
};

const App = () => {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider attribute="class" defaultTheme="dark" forcedTheme="dark" enableSystem={false}>
        <TooltipProvider>
          <Toaster />
          <Sonner />
          <ErrorBoundary>
            <BrowserRouter>
              <ScrollToTop />
              <AppContent />
            </BrowserRouter>
          </ErrorBoundary>
        </TooltipProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
};

export default App;
