import { defineConfig } from "cf/config";

/**
 * Hosting on Cloudflare: static files only, no Worker code, so requests are free. See docs/hosting.md.
 * `accountId` pins the account that owns the site, so a login with several accounts can never deploy to another one.
 */
export default defineConfig({
  accountId: "SET-THIS-TO-THE-SITE-OWNERS-ACCOUNT-ID",
  worker: {
    name: "preritayadav-com",
    compatibilityDate: "2026-12-01",
    assets: { htmlHandling: "auto-trailing-slash", notFoundHandling: "404-page" },
  },
});
