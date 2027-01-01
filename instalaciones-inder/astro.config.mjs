import { defineConfig } from "astro/config";
import sitemap from "@astrojs/sitemap";
import { URL_WEB } from "./src/data/publicacion";

export default defineConfig({
  site: URL_WEB,
  trailingSlash: "always",
  integrations: [sitemap()],
  build: { inlineStylesheets: "always" },
  devToolbar: { enabled: false },
});
