import { BUILD_DONE_KEY } from "./buildFlag";
import { BUILD_STYLE_KEY, STYLE_IDS } from "./builtStyles";
import { SITE_CSS_KEY, SITE_KEY, SITE_PAGE_PREFIX } from "./builtSite/store";
import { CONTENT_OVERRIDES_KEY } from "./contentOverrides";

/**
 * Style and script for the <head> of every page (src/layouts/Base.astro). They keep rendered pages from flashing
 * something that is about to be replaced, so they must run before the first paint:
 * - `content-pending` on <html> hides the content while saved canvas edits are applied (components/content/ContentGate.tsx).
 *   Only in browsers that have edits.
 * - `build-pending` shows the build gate instead of the page until the fake build has run in this browser
 *   (components/rendered/BuildGate.tsx). rendered.css does the hiding.
 * - `data-style` picks the stylesheet of the last build (lib/builtStyles.ts). The gate has none.
 * - `fillShell` puts the page this browser has built, and its stylesheet, into the empty shell (lib/builtSite/store.ts). When
 *   there is no copy that is still good, `site-pending` shows the spinner while components/rendered/mountPage.ts gets one.
 */

/** The element of a shell the page goes in. It knows the `data-revision` of the content the site was made with. */
export const SHELL_ID = "built-page";
export const SHELL_STYLE_ID = "built-style";

declare global {
  interface Window {
    /** True when the shell has its page. */
    fillShell?: (doc: Document, path: string) => boolean;
  }
}

// The spinner is scoped to pages that have a gate (:has), so a stray `content-pending` class can never leave one stuck.
export const GATE_CSS = `
.content-pending [data-content-gate]{visibility:hidden}
.site-pending:has(#${SHELL_ID})::after,.content-pending:has([data-content-gate])::after{content:"";position:fixed;top:50%;left:50%;width:20px;height:20px;margin:-10px 0 0 -10px;
border:1.5px solid color-mix(in srgb,currentColor 20%,transparent);border-top-color:currentColor;border-radius:50%;opacity:0;
animation:content-gate-in .2s linear .2s forwards,content-gate-spin .7s linear infinite}
@keyframes content-gate-in{to{opacity:1}}
@keyframes content-gate-spin{to{transform:rotate(360deg)}}
@media (prefers-reduced-motion:reduce){.site-pending:has(#${SHELL_ID})::after,.content-pending:has([data-content-gate])::after{animation:content-gate-in .2s linear .2s forwards}}
`;

// Runs on load, and on the incoming page of every client side navigation before it is shown. Blocked storage fails
// open (the page shows), and each check has its own try so one cannot take the other down.
export const GATE_SCRIPT = `(function(){function gate(root,p){if(p!=="/rendered"&&p.indexOf("/rendered/")!==0)return;
try{if(localStorage.getItem(${JSON.stringify(CONTENT_OVERRIDES_KEY)}))root.classList.add("content-pending")}catch(e){}
try{if(localStorage.getItem(${JSON.stringify(BUILD_DONE_KEY)})!=="1")root.classList.add("build-pending");
else{var s=localStorage.getItem(${JSON.stringify(BUILD_STYLE_KEY)});if(${JSON.stringify(STYLE_IDS.slice(1))}.indexOf(s)>-1)root.dataset.style=s}}catch(e){}}
window.fillShell=function(doc,p){var el=doc.getElementById(${JSON.stringify(SHELL_ID)}),root=doc.documentElement;if(!el)return false;
if(el.firstChild)return true;if(root.classList.contains("build-pending"))return false;p=p.length>1?p.replace(/\\/$/,""):p;
try{var i=JSON.parse(localStorage.getItem(${JSON.stringify(SITE_KEY)})),c=localStorage.getItem(${JSON.stringify(SITE_CSS_KEY)}),h=localStorage.getItem(${JSON.stringify(SITE_PAGE_PREFIX)}+p);
if(i&&c&&h&&i.revision===el.dataset.revision&&i.style===(root.dataset.style||"quiet")){var s=doc.getElementById(${JSON.stringify(SHELL_STYLE_ID)});
if(!s){s=doc.createElement("style");s.id=${JSON.stringify(SHELL_STYLE_ID)};doc.head.append(s)}if(s.textContent!==c)s.textContent=c;el.innerHTML=h;root.classList.remove("site-pending");return true}}catch(e){}
root.classList.add("site-pending");return false};
gate(document.documentElement,location.pathname);
document.addEventListener("astro:before-swap",function(e){gate(e.newDocument.documentElement,e.to.pathname);window.fillShell(e.newDocument,e.to.pathname)})})()`;

/** Only in `bun dev`: `/rendered?style=night` shows a style without running builds until it comes up. */
export const DEV_STYLE_SCRIPT = `(function(){var s=new URLSearchParams(location.search).get("style");
if(s)try{localStorage.setItem(${JSON.stringify(BUILD_STYLE_KEY)},s);localStorage.setItem(${JSON.stringify(BUILD_DONE_KEY)},"1")}catch(e){}})()`;
