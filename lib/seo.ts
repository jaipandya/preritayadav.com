export const SITE_URL = "https://preritayadav.com";
export const SITE_NAME = "Prerita Yadav";
export const SITE_TITLE = "Prerita Yadav, Product Designer";
export const SITE_DESCRIPTION =
  "Portfolio of Prerita Yadav, a product designer crafting intuitive, human-centered experiences. Explore selected work, case studies, and design thinking.";

/** Everything the <head> of a page says about it (src/layouts/Base.astro). */
export type PageMeta = {
  title: string;
  description: string;
  /** Path of the canonical URL. Pages kept out of search have none. */
  canonical?: string;
  robots: string;
  /** Preview card when the page is shared. `path` is the page the card links to and takes its image from. */
  share: { title: string; description: string; path: string; imageAlt: string };
};

const INDEXED = "index, follow";
export const GOOGLEBOT = "index, follow, max-image-preview:large, max-snippet:-1";

export const isIndexed = (meta: PageMeta) => meta.robots === INDEXED;

/** The home page. Its share card is also used by the pages that are kept out of search. */
export const homeMetadata: PageMeta = {
  title: SITE_TITLE,
  description: SITE_DESCRIPTION,
  canonical: "/",
  robots: INDEXED,
  share: {
    title: SITE_TITLE,
    description: "Portfolio of Prerita Yadav, a product designer crafting intuitive, human-centered experiences.",
    path: "/",
    imageAlt: SITE_TITLE,
  },
};

const withSiteName = (title: string) => `${title} | ${SITE_NAME}`;

/** A public page: indexed, with its own canonical URL and share card. `title` is the short title, without the site name. */
export function pageMetadata({
  title,
  description,
  path,
  imageAlt,
}: {
  title: string;
  description: string;
  /** Path on the canvas site, e.g. `/about`. */
  path: string;
  /** Describes the page's share image (lib/og/shareImages.tsx). */
  imageAlt: string;
}): PageMeta {
  return {
    title: withSiteName(title),
    description,
    canonical: path,
    robots: INDEXED,
    share: { title: withSiteName(title), description, path, imageAlt },
  };
}

/** A page kept out of search: no canonical URL, and the home page's share card. */
export function unlistedMetadata({
  title,
  description = SITE_DESCRIPTION,
  follow = true,
}: {
  title?: string;
  description?: string;
  follow?: boolean;
} = {}): PageMeta {
  return {
    title: title ? withSiteName(title) : SITE_TITLE,
    description,
    robots: follow ? "noindex, follow" : "noindex, nofollow",
    share: homeMetadata.share,
  };
}

/** Path of the image shown when a page is shared. Pages with one are listed in lib/og/shareImages.tsx. */
export const shareImagePath = (path: string) => `${path === "/" ? "" : path}/opengraph-image.png`;

/** Absolute URLs of the screenshots a case study shows on the canvas. They are shapes, not `<img>` tags, so the sitemap and JSON-LD are how search engines learn about them. */
export function workImageUrls(item: { atAGlanceImages?: { src: string }[] }): string[] {
  return (item.atAGlanceImages ?? []).map((image) => `${SITE_URL}${image.src}`);
}

/** A person's portrait for structured data. */
export const PERSON_IMAGE = `${SITE_URL}/rendered/generated/about-portrait-watercolor.webp`;

// ─── Structured data (JSON-LD) ─────────────────────────────────

export const personJsonLd = {
  "@context": "https://schema.org",
  "@type": "Person",
  name: SITE_NAME,
  url: SITE_URL,
  image: PERSON_IMAGE,
  jobTitle: "Product Designer",
  description: "Product designer crafting intuitive, human-centered experiences for startups and enterprises.",
  sameAs: ["https://www.linkedin.com/in/preritayadav/", "https://medium.com/@preritayadav"],
};

export const aboutJsonLd = {
  "@context": "https://schema.org",
  "@type": "ProfilePage",
  "@id": `${SITE_URL}/about#profile`,
  url: `${SITE_URL}/about`,
  name: `About ${SITE_NAME}`,
  mainEntity: { "@type": "Person", name: SITE_NAME, url: SITE_URL, image: PERSON_IMAGE, jobTitle: "Product Designer" },
};

type Work = { slug: string; title: string; company: string; tagline: string; atAGlanceImages?: { src: string }[] };

export function workListJsonLd(items: Work[]) {
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: `Selected work by ${SITE_NAME}`,
    itemListElement: items.map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      url: `${SITE_URL}/work/${item.slug}`,
      name: `${item.title}, ${item.company}`,
    })),
  };
}

export function caseStudyJsonLd(item: Work) {
  const url = `${SITE_URL}/work/${item.slug}`;
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CreativeWork",
        "@id": `${url}#work`,
        name: `${item.title}, ${item.company}`,
        description: item.tagline,
        url,
        image: [`${SITE_URL}${shareImagePath(`/work/${item.slug}`)}`, ...workImageUrls(item)],
        creator: { "@type": "Person", name: SITE_NAME, url: SITE_URL },
        about: item.company,
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
          { "@type": "ListItem", position: 2, name: "Work", item: `${SITE_URL}/work` },
          { "@type": "ListItem", position: 3, name: item.title, item: url },
        ],
      },
    ],
  };
}
