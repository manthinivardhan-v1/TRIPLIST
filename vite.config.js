import { defineConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  build: { target: "es2022", chunkSizeWarningLimit: 1500 },
  plugins: [
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["icon.svg", "icon-192.png", "icon-512.png"],
      manifest: {
        name: "Meghalaya travel diary",
        short_name: "Meghalaya",
        description: "Day-by-day checklist, offline map, packing list, rules, reminders and money for our Meghalaya trip.",
        theme_color: "#0d4334",
        background_color: "#0d4334",
        display: "standalone",
        start_url: "/#days",
        icons: [
          { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
          { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
          { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
        ],
      },
      workbox: {
        // app shell + fonts/sprites for the map are precached; the 20 MB of tiles are
        // saved on demand from the Map tab ("Download offline map") into the map-tiles cache.
        globPatterns: ["**/*.{js,mjs,css,html,svg,png,woff2}", "map/manifest.json"],
        globIgnores: ["map/tiles/**"],
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
        navigateFallback: "/index.html",
        navigateFallbackDenylist: [/^\/map\//, /^\/__/],
        runtimeCaching: [
          { urlPattern: ({ url }) => url.pathname.startsWith("/map/"), handler: "CacheFirst", options: { cacheName: "map-tiles" } },
          { urlPattern: ({ url }) => url.origin === "https://fonts.googleapis.com" || url.origin === "https://fonts.gstatic.com", handler: "StaleWhileRevalidate", options: { cacheName: "google-fonts" } },
        ],
      },
    }),
  ],
});
