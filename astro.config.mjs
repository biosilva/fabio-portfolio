// @ts-check
import { defineConfig } from "astro/config";
import react from "@astrojs/react";

// https://docs.astro.build/en/reference/configuration-reference/
export default defineConfig({
  site: "https://www.fabiosilva.design",
  // Keep the same URLs as the Framer site (/redesign_tw, /about, …)
  trailingSlash: "ignore",
  build: { format: "directory" },
  // React is only used for the animated case-study demos
  integrations: [react()],
  // Old URLs that were already shared (CV, portfolio links)
  redirects: {
    "/cv": "/about",
    "/portfolio": "/work",
    "/home-v2": "/",
  },
});
