import react from "@astrojs/react";
import { defineConfig, fontProviders } from "astro/config";
import { generateImages } from "./scripts/generate-images";
import { apiPlugin } from "./scripts/api-plugin";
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
  // The rendered site: the first two for its quiet style, then one or two for each of the others (src/styles/built).
  // Downloaded at build time and served from this site.
  fonts: [
    { provider: fontProviders.google(), name: "Geist", cssVariable: "--font-r-sans", weights: ["100 900"], styles: ["normal"], subsets: ["latin"] },
    { provider: fontProviders.google(), name: "Geist Mono", cssVariable: "--font-r-mono", weights: [400], styles: ["normal"], subsets: ["latin"] },
    { provider: fontProviders.google(), name: "Onest", cssVariable: "--font-onest", weights: ["400 700"], styles: ["normal"], subsets: ["latin"] },
    { provider: fontProviders.google(), name: "Newsreader", cssVariable: "--font-newsreader", weights: ["300 500"], styles: ["normal", "italic"], subsets: ["latin"], options: { experimental: { variableAxis: { opsz: [["6", "72"]] } } } },
    { provider: fontProviders.google(), name: "Archivo", cssVariable: "--font-archivo", weights: ["400 900"], styles: ["normal"], subsets: ["latin"], options: { experimental: { variableAxis: { wdth: [["100", "125"]] } } } },
    { provider: fontProviders.google(), name: "Instrument Sans", cssVariable: "--font-instrument", weights: ["400 600"], styles: ["normal"], subsets: ["latin"] },
    { provider: fontProviders.google(), name: "Young Serif", cssVariable: "--font-young", weights: [400], styles: ["normal"], subsets: ["latin"] },
    { provider: fontProviders.google(), name: "Figtree", cssVariable: "--font-figtree", weights: ["400 700"], styles: ["normal"], subsets: ["latin"] },
  ],
  vite: { plugins: [takesPlugin(), apiPlugin()], define: { __BUILD_YEAR__: String(new Date().getFullYear()) } },
});
