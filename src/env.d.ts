/// <reference types="astro/client" />

/** Set in astro.config.ts. */
declare const __BUILD_YEAR__: number;

interface ImportMetaEnv {
  /** Google Search Console HTML-tag token. Not needed if the domain is verified through DNS. */
  readonly GOOGLE_SITE_VERIFICATION?: string;
}
