import { defineConfig } from "cf/config";

/**
 * Hosting on Cloudflare: static files only, no Worker code, so requests are free. See docs/hosting.md.
 * `accountId` pins the account that owns the site, for logins that can see several. CLOUDFLARE_ACCOUNT_ID in the environment wins over it.
 */
export default defineConfig({
  accountId: "SET-THIS-TO-THE-SITE-OWNERS-ACCOUNT-ID",
  worker: {
    name: "preritayadav-com",
    compatibilityDate: "2026-12-01",
    assets: { htmlHandling: "auto-trailing-slash", notFoundHandling: "404-page" },
  },
});
