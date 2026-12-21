import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { TeamPicker } from "@/season4/components/s4/TeamPicker";
import { addUsedMs, getMyTeam, markTeamAsked, setMyTeam, setTeamNotice, shouldAsk, teamAsked, usedMs } from "@/season4/lib/myTeam";
import { alertsFollowTeam, savedPrefs } from "@/season4/data/push";

const TICK_MS = 10_000;

/**
 * Asks "Who do you support?" once, full screen, after about 2 minutes of using the app.
 * Time counts only while the app is on screen, across visits. It waits while a match or any
 * other window is open, and only appears on Home, Matches, Points Table or Stats.
 */
export const PickTeamPrompt = () => {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    // Fans who already chose a team for match alerts have answered this already
    const alertTeam = savedPrefs()?.team_id;
    if (!getMyTeam() && alertTeam) setMyTeam(alertTeam);
  }, []);

  useEffect(() => {
    if (teamAsked() || getMyTeam()) return;
    const tick = () => {
      if (document.visibilityState !== "visible") return;
      addUsedMs(TICK_MS);
      const ask = shouldAsk({
        usedMs: usedMs(),
        asked: teamAsked(),
        hasTeam: !!getMyTeam(),
        path: window.location.pathname,
        dialogOpen: !!document.querySelector('[role="dialog"], [role="alertdialog"]'),
      });
      if (ask) setOpen(true);
    };
    const id = window.setInterval(tick, TICK_MS);
    return () => window.clearInterval(id);
  }, [pathname]);

  const finish = (teamId: string | null) => {
    if (teamId) {
      setMyTeam(teamId);
      alertsFollowTeam(teamId);
      setTeamNotice("saved");
    } else {
      markTeamAsked();
      setTeamNotice("skipped");
    }
    setOpen(false);
    navigate("/teams");
    window.scrollTo({ top: 0 });
  };

  return <TeamPicker open={open} closeLabel="Skip" onSave={(id) => finish(id)} onClose={() => finish(null)} />;
};
