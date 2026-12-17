// Force clean rebuild - React initialization fix
import { lazy, Suspense, useState, useEffect } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, useLocation } from "react-router-dom";
import { ThemeProvider } from "next-themes";
import { ScrollToTop } from "@/components/ScrollToTop";
import ErrorBoundary from "@/components/ErrorBoundary";
import Welcome from "@/season4/pages/Welcome";
import { shouldShowWelcomeOnOpen, useLastActive } from "@/season4/hooks/useLastActive";

// The pages, footer and bottom bar live in AppShell and load separately, so the welcome
// screen can appear without waiting for them.
const loadAppShell = () => import("@/season4/AppShell");
const AppShell = lazy(loadAppShell);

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

  // While the welcome screen is up, fetch the rest of the app quietly once the page has
  // finished loading, so "Enter Season 4" opens straight away.
  useEffect(() => {
    if (!showWelcome) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const warm = () => {
      timer = setTimeout(() => void loadAppShell().catch(() => {}), 1200);
    };
    if (document.readyState === "complete") warm();
    else window.addEventListener("load", warm, { once: true });
    return () => {
      window.removeEventListener("load", warm);
      if (timer) clearTimeout(timer);
    };
  }, [showWelcome]);

  if (showWelcome) return <Welcome onDone={() => setIntroPending(false)} />;

  return (
    <Suspense fallback={<div className="min-h-screen bg-s4-ground" aria-busy="true" />}>
      <AppShell showRating={showRating} onRatingClose={handleClose} />
    </Suspense>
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
