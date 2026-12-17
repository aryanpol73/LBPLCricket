import { useEffect, useState } from "react";
import { Bell, BellOff, Check } from "lucide-react";
import { toast } from "sonner";
import { supabase as db } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Switch } from "@/season4/components/ui/switch";
import { TeamLogo } from "@/season4/components/s4/TeamLogo";
import { defaultPrefs, type AlertKind, type AlertPrefs } from "@/season4/lib/alerts";
import { alertsAsked, markAlertsAsked, pushSupport, savedPrefs, turnOffAlerts, turnOnAlerts } from "@/season4/data/push";
import { cn } from "@/lib/utils";

interface Team {
  id: string;
  name: string;
  logo_url: string | null;
}

const KIND_LABELS: { kind: AlertKind; label: string; help: string; teamOnly?: boolean }[] = [
  { kind: "start", label: "Match starting", help: "When the toss is done" },
  { kind: "wicket", label: "Every wicket", help: "Your team's matches", teamOnly: true },
  { kind: "innings", label: "Innings break and target", help: "Your team's matches", teamOnly: true },
  { kind: "result", label: "Match result", help: "Who won" },
  { kind: "over", label: "Score after every over", help: "Many alerts: about 20 a match" },
];

const bigButton =
  "flex min-h-[56px] w-full items-center justify-center gap-2 rounded-2xl px-5 text-lg font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-s4-lilac disabled:opacity-60";

/**
 * The match alerts screen: pick your team (or All matches), choose which alerts, turn on/off.
 * Opened from the home card, the More menu and Settings > Notifications.
 */
export const MatchAlertsPanel = ({ onDone }: { onDone?: () => void }) => {
  const [teams, setTeams] = useState<Team[]>([]);
  const current = savedPrefs();
  const [prefs, setPrefs] = useState<AlertPrefs>(current ?? defaultPrefs(null));
  const [teamChosen, setTeamChosen] = useState<boolean>(!!current);
  const [busy, setBusy] = useState(false);
  const support = pushSupport();

  useEffect(() => {
    db.from("s4_teams").select("id, name, logo_url").order("display_order").then(({ data }) => setTeams(data ?? []));
  }, []);

  const chooseTeam = (teamId: string | null) => {
    // Keep "every over" if they had turned it on; the rest follow the team choice
    setPrefs({ ...defaultPrefs(teamId), over: prefs.over });
    setTeamChosen(true);
    window.scrollTo({ top: 0 });
  };

  const save = async () => {
    setBusy(true);
    try {
      await turnOnAlerts(prefs);
      toast.success("Match alerts are on");
      onDone?.();
    } catch (e) {
      toast.error((e as Error).message, { duration: 8000 });
    } finally {
      setBusy(false);
    }
  };

  const off = async () => {
    setBusy(true);
    await turnOffAlerts();
    markAlertsAsked();
    setBusy(false);
    toast.success("Match alerts are off");
    onDone?.();
  };

  if (support === "needs-install") {
    return (
      <div className="space-y-4 text-lg text-white">
        <p>On iPhone, match alerts work only from the app on your Home Screen.</p>
        <ol className="list-decimal space-y-2 pl-6 text-s4-lilac">
          <li>Tap the <b className="text-white">Share</b> button at the bottom of Safari</li>
          <li>Tap <b className="text-white">Add to Home Screen</b></li>
          <li>Open LBPL from your Home Screen and turn alerts on there</li>
        </ol>
        <button type="button" className={cn(bigButton, "bg-white/10 text-white")} onClick={() => { markAlertsAsked(); onDone?.(); }}>
          OK
        </button>
      </div>
    );
  }

  if (support === "unsupported" || support === "blocked") {
    return (
      <div className="space-y-4 text-lg text-white">
        <p>
          {support === "blocked"
            ? "Alerts are blocked for this site. Allow notifications for lbplofficial.com in your phone's settings, then come back here."
            : "This phone or browser can't show match alerts. Try Chrome on Android, or the app on an iPhone Home Screen."}
        </p>
        <button type="button" className={cn(bigButton, "bg-white/10 text-white")} onClick={() => { markAlertsAsked(); onDone?.(); }}>
          OK
        </button>
      </div>
    );
  }

  if (!teamChosen) {
    return (
      <div className="space-y-3">
        <p className="text-lg text-white">Which team do you support? You'll get every wicket of their matches.</p>
        <button type="button" className={cn(bigButton, "border border-s4-lilac/40 bg-transparent text-white")} onClick={() => chooseTeam(null)}>
          Skip: no team, just start and result of every match
        </button>
        <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {teams.map((t) => (
            <li key={t.id}>
              <button
                type="button"
                onClick={() => chooseTeam(t.id)}
                className="flex min-h-[56px] w-full items-center gap-3 rounded-2xl border border-white/15 bg-white/[0.06] px-4 text-left text-lg font-semibold text-white hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-s4-lilac"
              >
                <TeamLogo name={t.name} src={t.logo_url} size={36} />
                <span className="min-w-0 flex-1 truncate">{t.name}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    );
  }

  const team = teams.find((t) => t.id === prefs.team_id);
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3 rounded-2xl bg-white/[0.06] p-3">
        {team ? <TeamLogo name={team.name} src={team.logo_url} size={40} /> : <Bell className="text-s4-lilac" size={32} aria-hidden="true" />}
        <div className="min-w-0 flex-1">
          <p className="text-sm text-s4-lilac">Alerts for</p>
          <p className="truncate text-lg font-bold text-white">{team ? team.name : "All matches"}</p>
        </div>
        <button type="button" onClick={() => setTeamChosen(false)} className="min-h-[48px] rounded-full border border-white/25 px-4 text-base font-semibold text-white">
          Change
        </button>
      </div>

      <ul className="space-y-2">
        {KIND_LABELS.filter((k) => !k.teamOnly || prefs.team_id).map((k) => (
          <li key={k.kind}>
            <label className="flex min-h-[60px] cursor-pointer items-center gap-3 rounded-2xl bg-white/[0.04] px-4 py-2">
              <span className="min-w-0 flex-1">
                <span className="block text-lg font-semibold text-white">{k.label}</span>
                <span className="block text-sm text-s4-lilac">{k.kind === "over" && !prefs.team_id ? "Every match: many alerts" : k.help}</span>
              </span>
              <Switch checked={prefs[k.kind]} onCheckedChange={(v) => setPrefs({ ...prefs, [k.kind]: v })} aria-label={k.label} />
            </label>
          </li>
        ))}
      </ul>

      <button type="button" disabled={busy} onClick={save} className={cn(bigButton, "bg-s4-royal text-white hover:bg-s4-royal/90")}>
        <Check aria-hidden="true" /> {busy ? "Turning on…" : current ? "Save alerts" : "Turn on alerts"}
      </button>
      {current && (
        <button type="button" disabled={busy} onClick={off} className={cn(bigButton, "bg-white/10 text-white")}>
          <BellOff aria-hidden="true" /> Turn off all alerts
        </button>
      )}
    </div>
  );
};

export const MatchAlertsDialog = ({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) => (
  <Dialog open={open} onOpenChange={onOpenChange}>
    <DialogContent className="max-h-[90dvh] overflow-y-auto border-white/10 bg-[#131038] sm:max-w-lg">
      <DialogHeader>
        <DialogTitle className="text-2xl text-white">Match alerts</DialogTitle>
        <DialogDescription className="text-base text-s4-lilac">Get a notification on this phone during LBPL matches.</DialogDescription>
      </DialogHeader>
      <MatchAlertsPanel onDone={() => onOpenChange(false)} />
    </DialogContent>
  </Dialog>
);

/** Home page card, shown until the person answers it once. */
export const MatchAlertsCard = () => {
  const [hidden, setHidden] = useState(() => alertsAsked() || !!savedPrefs());
  const [open, setOpen] = useState(false);
  if (hidden) return null;
  return (
    <section className="container mx-auto px-4 pt-4" aria-label="Match alerts">
      <div className="flex flex-col gap-3 rounded-2xl border border-s4-lilac/30 bg-[#131038] p-4 sm:flex-row sm:items-center">
        <Bell className="hidden shrink-0 text-s4-blush sm:block" size={36} aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <p className="text-xl font-bold text-white">Get match alerts</p>
          <p className="text-base text-s4-lilac">Pick your team for wickets and results on your phone.</p>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={() => setOpen(true)} className={cn(bigButton, "bg-s4-royal text-white sm:w-auto")}>
            Pick my team
          </button>
          <button type="button" onClick={() => { markAlertsAsked(); setHidden(true); }} className={cn(bigButton, "bg-white/10 text-white sm:w-auto")}>
            Not now
          </button>
        </div>
      </div>
      <MatchAlertsDialog open={open} onOpenChange={(o) => { setOpen(o); if (!o && (alertsAsked() || savedPrefs())) setHidden(true); }} />
    </section>
  );
};
