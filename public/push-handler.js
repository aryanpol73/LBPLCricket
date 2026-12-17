/* Season 4 match alerts. Loaded into the generated service worker (sw.js) by vite.config.ts. */
self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch (e) {
    data = { title: "LBPL", body: event.data ? event.data.text() : "" };
  }
  event.waitUntil(
    self.registration.showNotification(data.title || "LBPL", {
      body: data.body || "",
      tag: data.tag,
      renotify: !!data.tag,
      icon: "/android-icon-192.png",
      badge: "/android-icon-192.png",
      data: { url: data.url || "/" },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = (event.notification.data && event.notification.data.url) || "/";
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((list) => {
      const open = list[0];
      if (open) {
        return open.focus().then((c) => (c && "navigate" in c ? c.navigate(url).catch(() => c) : c));
      }
      return self.clients.openWindow(url);
    }),
  );
});
