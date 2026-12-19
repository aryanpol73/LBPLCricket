import { GOOGLE_DRIVE } from "@/season4/config/googleDrive";

/**
 * Google sign-in + Google Picker for the admin photo import.
 * The scope is drive.file: the app can open only the photos the admin picks, nothing else in Drive.
 */

const SCOPE = "https://www.googleapis.com/auth/drive.file";

type TokenResponse = { access_token?: string; error?: string; error_description?: string; expires_in?: number };
type TokenClient = { requestAccessToken: (o?: { prompt?: string }) => void };
type PickedDoc = { id: string; name: string; mimeType: string };
type PickerResult = { action: string; docs?: PickedDoc[] };
type PickerBuilder = {
  addView: (v: unknown) => PickerBuilder;
  enableFeature: (f: unknown) => PickerBuilder;
  setOAuthToken: (t: string) => PickerBuilder;
  setDeveloperKey: (k: string) => PickerBuilder;
  setAppId: (id: string) => PickerBuilder;
  setOrigin: (o: string) => PickerBuilder;
  setTitle: (t: string) => PickerBuilder;
  setMaxItems: (n: number) => PickerBuilder;
  setCallback: (cb: (r: PickerResult) => void) => PickerBuilder;
  build: () => { setVisible: (v: boolean) => void };
};
type GoogleGlobal = {
  accounts: { oauth2: { initTokenClient: (o: { client_id: string; scope: string; callback: (r: TokenResponse) => void; error_callback?: (e: { type?: string; message?: string }) => void }) => TokenClient } };
  picker: {
    PickerBuilder: new () => PickerBuilder;
    DocsView: new (viewId?: unknown) => { setIncludeFolders: (b: boolean) => unknown; setMode: (m: unknown) => unknown };
    ViewId: { DOCS_IMAGES: unknown };
    DocsViewMode: { GRID: unknown };
    Feature: { MULTISELECT_ENABLED: unknown; SUPPORT_DRIVES: unknown };
    Action: { PICKED: string; CANCEL: string };
  };
};
declare global {
  interface Window {
    google?: GoogleGlobal;
    gapi?: { load: (lib: string, o: { callback: () => void; onerror?: () => void }) => void };
  }
}

const scripts = new Map<string, Promise<void>>();
const loadScript = (src: string) => {
  let p = scripts.get(src);
  if (!p) {
    p = new Promise<void>((resolve, reject) => {
      const s = document.createElement("script");
      s.src = src;
      s.async = true;
      s.onload = () => resolve();
      s.onerror = () => {
        scripts.delete(src);
        reject(new Error("Couldn't reach Google. Check the internet connection and try again."));
      };
      document.head.appendChild(s);
    });
    scripts.set(src, p);
  }
  return p;
};

let pickerReady: Promise<void> | null = null;
let tokenClient: TokenClient | null = null;
let pendingToken: { resolve: (t: string) => void; reject: (e: Error) => void } | null = null;
let token: { value: string; until: number } | null = null;

/** Loads Google's sign-in and Picker scripts ahead of the tap, so the sign-in popup isn't blocked. */
export const prepareGoogleDrive = async () => {
  await Promise.all([loadScript("https://accounts.google.com/gsi/client"), loadScript("https://apis.google.com/js/api.js")]);
  pickerReady ??= new Promise<void>((resolve, reject) =>
    window.gapi!.load("picker", { callback: resolve, onerror: () => reject(new Error("Couldn't load the Google Drive picker.")) }),
  );
  await pickerReady;
  if (!tokenClient) {
    tokenClient = window.google!.accounts.oauth2.initTokenClient({
      client_id: GOOGLE_DRIVE.clientId,
      scope: SCOPE,
      callback: (r) => {
        const waiting = pendingToken;
        pendingToken = null;
        if (!waiting) return;
        if (r.access_token) {
          token = { value: r.access_token, until: Date.now() + ((r.expires_in ?? 3600) - 120) * 1000 };
          waiting.resolve(r.access_token);
        } else waiting.reject(new Error(r.error_description || "Google sign-in didn't finish."));
      },
      error_callback: (e) => {
        const waiting = pendingToken;
        pendingToken = null;
        waiting?.reject(new Error(e.type === "popup_closed" ? "Google sign-in was closed before it finished." : e.type === "popup_failed_to_open" ? "The Google sign-in window was blocked. Allow pop-ups for this site and try again." : "Google sign-in didn't finish."));
      },
    });
  }
};

/** Must be called straight from a tap. Reuses the sign-in for about an hour. */
const signIn = () => {
  if (token && token.until > Date.now()) return Promise.resolve(token.value);
  return new Promise<string>((resolve, reject) => {
    pendingToken = { resolve, reject };
    tokenClient!.requestAccessToken({ prompt: "" });
  });
};

/** The Google Cloud project number is the start of the OAuth client id. The Picker needs it for drive.file. */
const projectNumber = () => GOOGLE_DRIVE.clientId.split("-")[0];

/** Signs in (if needed) and opens Google's own photo picker. Resolves with the picked photos, or [] if cancelled. */
export const pickDrivePhotos = async (): Promise<{ files: PickedDoc[]; accessToken: string }> => {
  const accessToken = await signIn();
  const g = window.google!.picker;
  const view = new g.DocsView(g.ViewId.DOCS_IMAGES);
  view.setIncludeFolders(true);
  view.setMode(g.DocsViewMode.GRID);
  return new Promise((resolve) => {
    new g.PickerBuilder()
      .addView(view)
      .enableFeature(g.Feature.MULTISELECT_ENABLED)
      .enableFeature(g.Feature.SUPPORT_DRIVES)
      .setMaxItems(300)
      .setTitle("Open the form's photo folder and select the photos")
      .setOAuthToken(accessToken)
      .setDeveloperKey(GOOGLE_DRIVE.apiKey)
      .setAppId(projectNumber())
      .setOrigin(window.location.origin)
      .setCallback((r) => {
        if (r.action === g.Action.PICKED) resolve({ files: (r.docs ?? []).filter((d) => d.mimeType?.startsWith("image/")), accessToken });
        else if (r.action === g.Action.CANCEL) resolve({ files: [], accessToken });
      })
      .build()
      .setVisible(true);
  });
};

const API = "https://www.googleapis.com/drive/v3/files";

/** Downloads one picked photo as a File. */
export const downloadDrivePhoto = async (doc: PickedDoc, accessToken: string): Promise<File> => {
  const res = await fetch(`${API}/${encodeURIComponent(doc.id)}?alt=media&supportsAllDrives=true`, { headers: { Authorization: `Bearer ${accessToken}` } });
  if (!res.ok) throw new Error(res.status === 404 || res.status === 403 ? "Google Drive didn't allow this photo to be opened." : "Couldn't download this photo.");
  const blob = await res.blob();
  return new File([blob], doc.name, { type: blob.type || doc.mimeType });
};

/**
 * Drive's own JPEG preview of a photo (used when a phone photo, such as iPhone HEIC, can't be opened
 * in the browser). Returns null when Drive has no preview.
 */
export const downloadDrivePreview = async (doc: PickedDoc, accessToken: string): Promise<File | null> => {
  try {
    const meta = await fetch(`${API}/${encodeURIComponent(doc.id)}?fields=thumbnailLink&supportsAllDrives=true`, { headers: { Authorization: `Bearer ${accessToken}` } });
    if (!meta.ok) return null;
    const { thumbnailLink } = (await meta.json()) as { thumbnailLink?: string };
    if (!thumbnailLink) return null;
    const res = await fetch(thumbnailLink.replace(/=s\d+$/, "=s1200"));
    if (!res.ok) return null;
    const blob = await res.blob();
    return new File([blob], doc.name.replace(/\.\w+$/, ".jpg"), { type: blob.type || "image/jpeg" });
  } catch {
    return null;
  }
};

export type { PickedDoc };
