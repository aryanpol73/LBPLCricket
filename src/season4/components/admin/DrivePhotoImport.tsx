import { useEffect, useMemo, useRef, useState } from "react";
import { AlertTriangle, CheckCircle2, CloudDownload, HelpCircle } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/season4/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { PlayerAvatar } from "@/season4/components/s4/PlayerAvatar";
import { driveImportReady } from "@/season4/config/googleDrive";
import { preparePhoto, savePreparedPhoto, type PersonProfile } from "@/season4/data/profiles";
import { downloadDrivePhoto, downloadDrivePreview, pickDrivePhotos, prepareGoogleDrive, type PickedDoc } from "@/season4/lib/googleDrive";
import { doubleChosen, guessPlayer, uploaderName } from "@/season4/lib/photoMatch";
import { errorText, fieldClass } from "./adminUi";

type Row = {
  key: string;
  fileName: string;
  status: "loading" | "ready" | "failed" | "saved";
  photo?: Blob;
  previewUrl?: string;
  personId: string | null;
  sure: boolean;
  sameName?: boolean;
  problem?: string;
};

const SKIP = "";
const PARALLEL = 4;

/**
 * "Import photos from Google Drive": the admin signs in with Google, picks the photos from the
 * form's Drive folder, checks the player guessed for each photo, then saves them all at once.
 */
export const DrivePhotoImport = ({ people, teamLabel, onSaved }: { people: PersonProfile[]; teamLabel: (personId: string) => string; onSaved: () => void }) => {
  const ready = driveImportReady();
  const [googleError, setGoogleError] = useState<string | null>(null);
  const [opening, setOpening] = useState(false);
  const [rows, setRows] = useState<Row[] | null>(null);
  const [saving, setSaving] = useState<{ done: number; total: number } | null>(null);
  const urls = useRef<string[]>([]);
  const run = useRef(0);

  useEffect(() => {
    if (ready) prepareGoogleDrive().catch((e: Error) => setGoogleError(e.message));
  }, [ready]);

  const byId = useMemo(() => new Map(people.map((p) => [p.id, p])), [people]);
  const sorted = useMemo(() => [...people].sort((a, b) => a.full_name.localeCompare(b.full_name)), [people]);
  const sameName = useMemo(() => {
    const count = new Map<string, number>();
    people.forEach((p) => count.set(p.full_name.toLowerCase(), (count.get(p.full_name.toLowerCase()) ?? 0) + 1));
    return (p: PersonProfile) => (count.get(p.full_name.toLowerCase()) ?? 0) > 1;
  }, [people]);

  const update = (key: string, patch: Partial<Row>) => setRows((rs) => rs?.map((r) => (r.key === key ? { ...r, ...patch } : r)) ?? rs);

  const freeUrls = () => {
    urls.current.forEach((u) => URL.revokeObjectURL(u));
    urls.current = [];
  };
  useEffect(() => freeUrls, []);

  const load = async (docs: PickedDoc[], accessToken: string, thisRun: number) => {
    let next = 0;
    const worker = async () => {
      while (next < docs.length && run.current === thisRun) {
        const doc = docs[next++];
        try {
          let photo: Blob;
          try {
            photo = await preparePhoto(await downloadDrivePhoto(doc, accessToken));
          } catch (first) {
            // Phone formats such as iPhone HEIC don't open in every browser: use Drive's own JPEG preview.
            const preview = await downloadDrivePreview(doc, accessToken);
            if (!preview) throw first;
            photo = await preparePhoto(preview);
          }
          if (run.current !== thisRun) return;
          const previewUrl = URL.createObjectURL(photo);
          urls.current.push(previewUrl);
          update(doc.id, { status: "ready", photo, previewUrl });
        } catch (e) {
          if (run.current === thisRun) update(doc.id, { status: "failed", personId: null, problem: (e as Error).message || "Couldn't open this photo." });
        }
      }
    };
    await Promise.all(Array.from({ length: Math.min(PARALLEL, docs.length) }, worker));
  };

  const start = async () => {
    if (!ready) return;
    setOpening(true);
    try {
      await prepareGoogleDrive();
      const { files, accessToken } = await pickDrivePhotos();
      if (files.length === 0) return;
      const thisRun = ++run.current;
      freeUrls();
      const fresh: Row[] = files.map((f) => ({ key: f.id, fileName: f.name, status: "loading", ...guessPlayer(f.name, people) }));
      // Photos that need a look go first; sure matches after.
      fresh.sort((a, b) => Number(a.sure) - Number(b.sure));
      setRows(fresh);
      void load(files, accessToken, thisRun);
    } catch (e) {
      toast.error((e as Error).message || "Couldn't open Google Drive.");
    } finally {
      setOpening(false);
    }
  };

  const close = () => {
    if (saving) return;
    run.current++;
    setRows(null);
    freeUrls();
  };

  const list = rows ?? [];
  const twice = doubleChosen(list.filter((r) => r.status === "ready").map((r) => r.personId));
  const toSave = list.filter((r) => r.status === "ready" && r.personId);
  const loading = list.filter((r) => r.status === "loading").length;
  const saved = list.filter((r) => r.status === "saved").length;
  const blocked = twice.size > 0;

  const saveAll = async () => {
    if (blocked || toSave.length === 0) return;
    setSaving({ done: 0, total: toSave.length });
    let ok = 0;
    let failed = 0;
    for (const r of toSave) {
      const person = byId.get(r.personId!);
      try {
        if (!person || !r.photo) throw new Error("Player not found");
        await savePreparedPhoto(person.id, r.photo, person.photo_url);
        update(r.key, { status: "saved" });
        ok++;
      } catch (e) {
        update(r.key, { problem: `Not saved: ${errorText(e as Error)}` });
        failed++;
      }
      setSaving({ done: ok + failed, total: toSave.length });
    }
    setSaving(null);
    onSaved();
    if (failed === 0) {
      toast.success(`${ok} ${ok === 1 ? "photo" : "photos"} saved`);
      if (list.every((r) => r.status !== "loading")) close();
    } else toast.error(`${ok} saved, ${failed} not saved. Those are still in the list.`);
  };

  return (
    <div className="mt-4 rounded-lg border border-border bg-background/40 p-3">
      <Button type="button" variant="secondary" className="h-12 w-full text-base" disabled={!ready || opening} onClick={start}>
        <CloudDownload /> {opening ? "Opening Google Drive…" : "Import photos from Google Drive"}
      </Button>
      <p className="mt-2 text-xs text-muted-foreground">
        {!ready
          ? "Google setup isn't finished yet: the two Google keys still need to be added to the app."
          : googleError ?? "Sign in with the Google account that owns the form, open the photo folder, select the photos (or all of them), then check each player before saving."}
      </p>

      <Dialog open={!!rows} onOpenChange={(o) => !o && close()}>
        <DialogContent className="flex max-h-[92dvh] flex-col gap-3 p-4 sm:max-w-2xl sm:p-6">
          <DialogHeader>
            <DialogTitle>Check the photos</DialogTitle>
            <DialogDescription>
              Make sure each photo has the right player. Choose "Skip this photo" for any you don't want. Nothing is saved until you press Save.
            </DialogDescription>
          </DialogHeader>

          <p className="text-sm text-muted-foreground" aria-live="polite">
            {loading > 0 ? `Getting photos from Drive: ${list.length - loading} of ${list.length}…` : `${list.length} ${list.length === 1 ? "photo" : "photos"}`}
            {saved > 0 ? ` · ${saved} saved` : ""}
          </p>

          <ul className="-mx-1 flex-1 space-y-2 overflow-y-auto px-1">
            {list.map((r) => {
              const person = r.personId ? byId.get(r.personId) : undefined;
              const uploader = uploaderName(r.fileName);
              return (
                <li key={r.key} className={`flex gap-3 rounded-lg border p-3 ${r.status === "saved" ? "border-border opacity-60" : person && twice.has(person.id) ? "border-destructive" : "border-border"}`}>
                  <div className="h-20 w-20 shrink-0 overflow-hidden rounded-md bg-muted">
                    {r.previewUrl ? <img src={r.previewUrl} alt={`Photo from ${uploader ?? r.fileName}`} className="h-full w-full object-cover" /> : (
                      <div className="flex h-full items-center justify-center p-1 text-center text-xs text-muted-foreground">{r.status === "failed" ? "Can't open" : "Loading…"}</div>
                    )}
                  </div>
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <p className="truncate text-xs text-muted-foreground" title={r.fileName}>{uploader ? `Sent by ${uploader}` : r.fileName}</p>
                    {r.status === "saved" ? (
                      <p className="flex items-center gap-1.5 text-sm font-medium text-success"><CheckCircle2 className="size-4" /> Saved for {person?.full_name}</p>
                    ) : r.status === "failed" ? (
                      <p className="flex items-center gap-1.5 text-sm text-destructive"><AlertTriangle className="size-4 shrink-0" /> {r.problem} Add this one by hand from the player's profile.</p>
                    ) : (
                      <>
                        <label className="sr-only" htmlFor={`imp-${r.key}`}>Player for this photo</label>
                        <select id={`imp-${r.key}`} className={fieldClass} value={r.personId ?? SKIP} disabled={!!saving}
                          onChange={(e) => update(r.key, { personId: e.target.value || null, sure: true, sameName: false, problem: undefined })}>
                          <option value={SKIP}>Skip this photo</option>
                          {sorted.map((p) => (
                            <option key={p.id} value={p.id}>{p.full_name}{sameName(p) || teamLabel(p.id) ? ` · ${teamLabel(p.id) || "No team"}` : ""}</option>
                          ))}
                        </select>
                        {r.problem ? (
                          <p className="text-sm text-destructive">{r.problem}</p>
                        ) : person && twice.has(person.id) ? (
                          <p className="flex items-center gap-1.5 text-sm text-destructive"><AlertTriangle className="size-4 shrink-0" /> {person.full_name} is chosen for more than one photo. Pick one.</p>
                        ) : !person && r.sameName ? (
                          <p className="flex items-center gap-1.5 text-sm text-orange-300"><HelpCircle className="size-4 shrink-0" /> Two players have this name. Choose the one in the right team.</p>
                        ) : !person ? (
                          <p className="flex items-center gap-1.5 text-sm text-orange-300"><HelpCircle className="size-4 shrink-0" /> Choose the player, or leave it on Skip.</p>
                        ) : !r.sure ? (
                          <p className="flex items-center gap-1.5 text-sm text-orange-300"><HelpCircle className="size-4 shrink-0" /> Best guess: please check the name.</p>
                        ) : null}
                        {person?.photo_url && !twice.has(person.id) ? (
                          <p className="flex items-center gap-2 text-xs text-muted-foreground">
                            <PlayerAvatar name={person.full_name} photoUrl={person.photo_url} className="h-6 w-6 bg-primary/20" textClassName="text-[10px]" />
                            Replaces their current photo
                          </p>
                        ) : null}
                      </>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>

          <div className="space-y-2 border-t border-border pt-3">
            {blocked ? <p className="text-sm text-destructive">Some players are chosen for two photos. Change one of them or set it to Skip.</p> : null}
            <Button type="button" className="h-12 w-full text-base" disabled={blocked || toSave.length === 0 || !!saving} onClick={saveAll}>
              {saving ? `Saving ${saving.done + 1 > saving.total ? saving.total : saving.done + 1} of ${saving.total}…` : toSave.length === 0 ? "No photos to save yet" : `Save ${toSave.length} ${toSave.length === 1 ? "photo" : "photos"}`}
            </Button>
            {loading > 0 && toSave.length > 0 && !saving ? <p className="text-center text-xs text-muted-foreground">You can save now; photos still loading can be saved after.</p> : null}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};
