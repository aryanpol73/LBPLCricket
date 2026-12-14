// The only place the app's offline worker is registered.
// It never registers in development, inside an iframe or on Lovable previews,
// and removes any worker left there by older versions of the app.

const APP_WORKER_PATHS = ["/sw.js", "/service-worker.js"];
const PREVIEW_LABEL = /^(?:id-preview|preview)(?:-[a-z0-9]+)?--.+$/;
const PROJECT_ID = "fc6c10fc-352e-49d4-98cc-d23f307de3e8";

export function isPreviewHost(hostname: string): boolean {
  const host = hostname.toLowerCase();
  const label = host.split(".")[0];
  const lovableDomain = [".lovable.app", ".gpt-eng.com", ".gptengineer.run"].some((d) => host.endsWith(d));
  if (lovableDomain && (PREVIEW_LABEL.test(label) || label === `project--${PROJECT_ID}-dev`)) return true;
  return ["lovableproject.com", "lovableproject-dev.com", "beta.lovable.dev"].some(
    (d) => host === d || host.endsWith(`.${d}`),
  );
}

function inIframe(): boolean {
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

async function unregisterAppWorkers() {
  const registrations = await navigator.serviceWorker.getRegistrations();
  await Promise.allSettled(
    registrations
      .filter((reg) => {
        const worker = reg.active || reg.waiting || reg.installing;
        return worker && APP_WORKER_PATHS.includes(new URL(worker.scriptURL).pathname);
      })
      .map((reg) => reg.unregister()),
  );
}

// Storage left behind by the hand-written worker of v1.1.2 and earlier
async function deleteLegacyCaches() {
  if (!("caches" in window)) return;
  const names = await caches.keys();
  await Promise.allSettled(names.filter((n) => n.startsWith("lbpl-")).map((n) => caches.delete(n)));
}

export function registerServiceWorker() {
  if (!("serviceWorker" in navigator)) return;

  const refused =
    !import.meta.env.PROD ||
    inIframe() ||
    isPreviewHost(window.location.hostname) ||
    new URLSearchParams(window.location.search).get("sw") === "off";

  if (refused) {
    unregisterAppWorkers().catch(() => {});
    return;
  }

  deleteLegacyCaches().catch(() => {});

  // When a new version takes over, load it the next time the app goes to the
  // background, so nobody is interrupted mid-use and nobody stays on old code.
  const hadController = !!navigator.serviceWorker.controller;
  let updateReady = false;
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (!hadController) return;
    updateReady = true;
    if (document.visibilityState === "hidden") window.location.reload();
  });

  const start = async () => {
    try {
      const registration = await navigator.serviceWorker.register("/sw.js", { scope: "/" });
      document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "hidden") {
          if (updateReady) window.location.reload();
        } else {
          registration.update().catch(() => {});
        }
      });
      // Keep a copy of the app shell so any page can open offline
      const pages = await caches.open("pages");
      if (!(await pages.match("/"))) await pages.add("/");
    } catch {
      // Offline support is optional; the app works without it
    }
  };

  if (document.readyState === "complete") start();
  else window.addEventListener("load", start, { once: true });
}
