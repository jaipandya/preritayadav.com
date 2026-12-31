import type { StyleId } from "../builtStyles";

/**
 * The addresses a build asks for. They look like the API of an agent that runs somewhere, and every build has its own:
 * `/api/v1/runs/run_k3Jx.../plan`. Behind them are static files, the same ones for everybody, made when the site is built
 * (./files.tsx, src/pages/api/v1/store/[...file].ts). Rules in `public/_redirects` lead one to the other, so no code runs for
 * a request and it stays free. The first letter of a run says which style it makes and which mistake it has in it.
 * docs/built-styles.md has the list.
 */
export const RUNS = "/api/v1/runs";
export const STORE = "/api/v1/store";

/** The mistake a build makes: a colour that is too weak, or another one that really happened (lib/buildLogStyles.ts). */
export type Mistake = "contrast" | "slip";
export type Variant = { style: StyleId; mistake: Mistake };

export const VARIANTS: Record<string, Variant> = {
  "7": { style: "quiet", mistake: "contrast" },
  k: { style: "soft", mistake: "contrast" },
  B: { style: "soft", mistake: "slip" },
  "3": { style: "editorial", mistake: "contrast" },
  v: { style: "editorial", mistake: "slip" },
  R: { style: "blocks", mistake: "contrast" },
  "9": { style: "blocks", mistake: "slip" },
  e: { style: "night", mistake: "contrast" },
  T: { style: "night", mistake: "slip" },
  "5": { style: "blush", mistake: "contrast" },
  q: { style: "blush", mistake: "slip" },
};

const ALPHABET = "0123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
const LENGTH = 21;

export function newRunId({ style, mistake }: Variant, random: () => number = Math.random): string {
  const all = Object.entries(VARIANTS).filter(([, v]) => v.style === style);
  const [letter] = all.find(([, v]) => v.mistake === mistake) ?? all[0];
  const rest = Array.from({ length: LENGTH }, () => ALPHABET[Math.floor(random() * ALPHABET.length)]);
  return `run_${letter}${rest.join("")}`;
}

export const variantOf = (run: string): Variant | undefined => (/^run_\w+$/.test(run) ? VARIANTS[run[4]] : undefined);

/** Folder of a variant in the store. */
export const folderOf = ({ style, mistake }: Variant) => `${style}/${mistake}`;

/** The stylesheet of a run, with its mistake in it: "artifacts/styles/soft-k". */
export const stylesheetOf = (run: string) => `artifacts/styles/${variantOf(run)!.style}-${run[4]}`;

/** "/rendered/work/ema" is the page "work/ema" in the API, and "/rendered" is "home". */
export const pageId = (rendered: string) => rendered.replace(/^\/rendered\/?/, "") || "home";
export const pagePath = (id: string) => (id === "home" ? "/rendered" : `/rendered/${id}`);

/**
 * [address, file]. The first rule that fits wins. `:splat` is what stood at the star. Cloudflare's own servers are pickier than its
 * local one: `run_k:id/artifacts/*` to `.../:splat`, right before `run_k:id/*`, worked here and was a 404 there. So a letter has one
 * rule, every file ends in something after `:splat`, and a new rule is only good when `tests/site.test.ts` passes on the live site.
 */
const RULES: [string, string][] = [
  [`${RUNS}/:run/context/*`, `${STORE}/context/:splat.json`],
  [`${RUNS}/:run/artifacts/pages/*`, `${STORE}/pages/:splat.json`],
  [`${RUNS}/:run/artifacts/styles/*`, `${STORE}/styles/:splat.css`],
  ...Object.entries(VARIANTS).map(([letter, variant]): [string, string] => [`${RUNS}/run_${letter}:id/*`, `${STORE}/${folderOf(variant)}/:splat.json`]),
  // Someone who opens a run in the browser finds the note.
  [`${RUNS}/:run`, "/api"],
];

/**
 * Which mistake a build makes. The weak colour of "blocks" is on the red band, and only two pages have one, so on the others it
 * would talk about something nobody can see.
 */
export function pickMistake(style: StyleId, page: string, random: () => number = Math.random): Mistake {
  if (style === "quiet") return "contrast";
  if (style === "blocks" && page !== "home" && page !== "about") return "slip";
  return random() > 0.6 ? "slip" : "contrast";
}

/** The rules as they stand in `public/_redirects` (`bun test` compares them). 200: the address stays what it is. */
export const redirectRules = () => RULES.map(([from, to]) => `${from} ${to} 200`);

/** The same for `bun dev`, which has no `_redirects`. */
export function storeFile(address: string): string | undefined {
  for (const [from, to] of RULES) {
    const match = address.match(new RegExp(`^${from.replace(/:\w+/g, "[^/]+").replace("*", "(.+)")}$`));
    if (match) return to.replace(":splat", match[1] ?? "");
  }
  return undefined;
}
