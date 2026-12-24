import react from "@astrojs/react";
import { defineConfig, fontProviders } from "astro/config";
import { generateImages } from "./scripts/generate-images";
import { takesPlugin } from "./scripts/takes-plugin";

export default defineConfig({
  site: "https://preritayadav.com",
  output: "static",
  // /about is served from about.html, without a trailing slash.
  trailingSlash: "never",
  build: { format: "file" },
  devToolbar: { enabled: false },
  // Links load the page they point to on hover, so it is there by the time they are clicked.
  prefetch: { prefetchAll: true, defaultStrategy: "hover" },
  integrations: [
    react(),
    { name: "image-variants", hooks: { "astro:config:setup": async () => void (await generateImages()) } },
  ],
  // The rendered site. Downloaded at build time and served from this site.
  fonts: [
    { provider: fontProviders.google(), name: "Geist", cssVariable: "--font-r-sans", weights: ["100 900"], styles: ["normal"], subsets: ["latin"] },
    { provider: fontProviders.google(), name: "Geist Mono", cssVariable: "--font-r-mono", weights: [400], styles: ["normal"], subsets: ["latin"] },
  ],
  vite: { plugins: [takesPlugin()], define: { __BUILD_YEAR__: String(new Date().getFullYear()) } },
});
