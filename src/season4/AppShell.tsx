import { lazy, Suspense } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import { ProtectedRoute } from "@/season4/components/ProtectedRoute";
import Footer from "@/season4/components/Footer";
import PwaBottomNav from "@/season4/components/PwaBottomNav";
import PwaInstallPrompt from "@/season4/components/PwaInstallPrompt";
import AppRatingDialog from "@/season4/components/AppRatingDialog";
import Index from "@/season4/pages/Index";
import { FEATURES } from "@/season4/config/features";
import { WithAppBar } from "@/season4/components/s4/WithAppBar";
import { PickTeamPrompt } from "@/season4/components/s4/PickTeamPrompt";

// Everything behind the welcome screen. This file is loaded only once the fan goes past the
// welcome screen (or opens a page directly), and every page except Home loads when it is opened,
// so the welcome screen never waits for pages it does not show.
const Matches = lazy(() => import("@/season4/pages/Matches"));
const Results = lazy(() => import("@/season4/pages/Results"));
const PointsTable = lazy(() => import("@/season4/pages/PointsTable"));
const Teams = lazy(() => import("@/season4/pages/Teams"));
const Stats = lazy(() => import("@/season4/pages/Stats"));
const Players = lazy(() => import("@/season4/pages/Players"));
const Gallery = lazy(() => import("@/season4/pages/Gallery"));
const Admin = lazy(() => import("@/season4/pages/Admin"));
const Awards = lazy(() => import("@/season4/pages/Awards"));
const Alerts = lazy(() => import("@/season4/pages/Alerts"));
const Rules = lazy(() => import("@/season4/pages/Rules"));
const Auth = lazy(() => import("@/season4/pages/Auth"));
const AuthCallback = lazy(() => import("@/season4/pages/AuthCallback"));
const Community = lazy(() => import("@/season4/pages/Community"));
const Sponsors = lazy(() => import("@/season4/pages/Sponsors"));
const NotFound = lazy(() => import("@/season4/pages/NotFound"));
const SettingsHome = lazy(() => import("@/season4/pages/settings/SettingsHome"));
const SettingsAbout = lazy(() => import("@/season4/pages/settings/SettingsAbout"));
const SettingsRules = lazy(() => import("@/season4/pages/settings/SettingsRules"));
const SettingsDeveloper = lazy(() => import("@/season4/pages/settings/SettingsDeveloper"));
const SettingsHelp = lazy(() => import("@/season4/pages/settings/SettingsHelp"));
const SettingsFavoriteTeam = lazy(() => import("@/season4/pages/settings/SettingsFavoriteTeam"));
const AppearanceSettings = lazy(() => import("@/season4/components/settings/AppearanceSettings"));
const NotificationSettings = lazy(() => import("@/season4/components/settings/NotificationSettings"));
const LiveScoreWidget = lazy(() => import("@/season4/pages/widget/LiveScoreWidget"));

/** Shown for the moment a page's code is arriving: the plain Season 4 background, nothing new. */
export const PageLoading = () => <div className="min-h-screen bg-s4-ground" aria-busy="true" />;

interface AppShellProps {
  showRating: boolean;
  onRatingClose: () => void;
}

const AppShell = ({ showRating, onRatingClose }: AppShellProps) => (
  <>
    <div className="min-h-screen flex flex-col">
      <div className="flex-1">
        <Suspense fallback={<PageLoading />}>
          <Routes>
            <Route path="/" element={<Index />} />
            <Route path="/matches" element={<Matches />} />
            <Route path="/results" element={<Results />} />
            <Route path="/awards" element={<WithAppBar><Awards /></WithAppBar>} />
            <Route path="/points-table" element={<WithAppBar><PointsTable /></WithAppBar>} />
            <Route path="/teams" element={<WithAppBar><Teams /></WithAppBar>} />
            <Route path="/stats" element={<WithAppBar><Stats /></WithAppBar>} />
            <Route path="/players" element={<WithAppBar><Players /></WithAppBar>} />
            <Route path="/gallery" element={FEATURES.gallery ? <WithAppBar><Gallery /></WithAppBar> : <Navigate to="/" replace />} />
            <Route
              path="/community"
              element={FEATURES.community ? <Community /> : <Navigate to="/" replace />}
            />
            <Route path="/sponsors" element={FEATURES.sponsors ? <Sponsors /> : <Navigate to="/" replace />} />
            <Route path="/alerts" element={<WithAppBar><Alerts /></WithAppBar>} />
            <Route path="/rules" element={<WithAppBar><Rules /></WithAppBar>} />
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
            <Route path="*" element={<WithAppBar><NotFound /></WithAppBar>} />
          </Routes>
        </Suspense>
      </div>
      <Footer />
      <PwaInstallPrompt />
      <PwaBottomNav />
      <PickTeamPrompt />
    </div>
    <AppRatingDialog open={showRating} onClose={onRatingClose} />
  </>
);

export default AppShell;
