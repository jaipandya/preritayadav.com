import { defineConfig } from "cf/config";

/**
 * Hosting on Cloudflare: static files only, no Worker code, so requests are free. See docs/hosting.md.
 * `accountId` pins the account that owns the site, for logins that can see several. CLOUDFLARE_ACCOUNT_ID in the environment wins over it.
 */
export default defineConfig({
  accountId: "e6303c1c4a0783307c895b30ed163202",
  worker: {
    name: "preritayadav-com",
    compatibilityDate: "2026-12-01",
    // One public address only, so search engines never see a copy.
    domains: ["preritayadav.com"],
    workersDev: false,
    previewUrls: false,
    assets: { htmlHandling: "auto-trailing-slash", notFoundHandling: "404-page" },
  },
});
