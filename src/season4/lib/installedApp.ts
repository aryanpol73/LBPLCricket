/**
 * True when LBPL is running as the installed app rather than as a website in a browser.
 * ?pwa=1 counts as installed, like in the Settings pages.
 */
export const isInstalledApp = () =>
  window.matchMedia("(display-mode: standalone)").matches ||
  window.matchMedia("(display-mode: fullscreen)").matches ||
  (navigator as Navigator & { standalone?: boolean }).standalone === true ||
  new URLSearchParams(window.location.search).get("pwa") === "1";
