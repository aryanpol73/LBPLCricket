import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { componentTagger } from "lovable-tagger";
import { VitePWA } from "vite-plugin-pwa";

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  server: {
    host: "::",
    port: 8080,
  },
  plugins: [
    react(),
    mode === "development" && componentTagger(),
    VitePWA({
      // The worker is registered only by src/lib/registerServiceWorker.ts
      registerType: "autoUpdate",
      injectRegister: null,
      manifest: false, // public/manifest.json is the manifest
      filename: "sw.js",
      devOptions: { enabled: false },
      workbox: {
        // Hashed build files only; pages are always fetched fresh first
        globPatterns: ["assets/**/*.{js,css,woff,woff2}"],
        navigateFallback: null,
        cleanupOutdatedCaches: true,
        // Season 4 match alerts (push notifications)
        importScripts: ["/push-handler.js"],
        skipWaiting: true,
        clientsClaim: true,
        runtimeCaching: [
          {
            urlPattern: ({ request, url }) =>
              request.mode === "navigate" && !url.pathname.startsWith("/~oauth"),
            handler: "NetworkFirst",
            options: {
              cacheName: "pages",
              plugins: [
                {
                  // Offline on a page never opened before: show the saved app shell
                  // (runs inside the worker, where `caches` is a global)
                  handlerDidError: async () =>
                    (await (globalThis as any).caches.match("/", { ignoreSearch: true })) || Response.error(),
                },
              ],
            },
          },
          {
            urlPattern: ({ request, sameOrigin }) => sameOrigin && request.destination === "image",
            handler: "StaleWhileRevalidate",
            options: {
              cacheName: "images",
              expiration: { maxEntries: 150, maxAgeSeconds: 60 * 60 * 24 * 30 },
            },
          },
          {
            // Live data: always from the network when online, last saved copy offline
            urlPattern: ({ request, url }) =>
              request.method === "GET" &&
              url.hostname.endsWith(".supabase.co") &&
              url.pathname.startsWith("/rest/v1/"),
            handler: "NetworkFirst",
            options: {
              cacheName: "api",
              expiration: { maxEntries: 100, maxAgeSeconds: 60 * 60 * 24 * 7 },
            },
          },
          {
            urlPattern: ({ url }) =>
              url.hostname.endsWith(".supabase.co") &&
              url.pathname.startsWith("/storage/v1/object/public/"),
            handler: "StaleWhileRevalidate",
            options: {
              cacheName: "remote-images",
              expiration: { maxEntries: 200, maxAgeSeconds: 60 * 60 * 24 * 30 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
        ],
      },
    }),
  ].filter(Boolean),
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
    dedupe: ["react", "react-dom", "react/jsx-runtime", "react/jsx-dev-runtime", "@tanstack/react-query", "@tanstack/query-core"],
  },
}));
