import type { ReactNode } from "react";

/** The React page behind an address of the built site. Each page is its own download. */
export async function loadPage(path: string): Promise<ReactNode> {
  const slug = path.match(/^\/rendered\/work\/([^/]+)$/)?.[1];
  if (slug) return import("./CaseStudyPage").then(({ CaseStudyPage }) => <CaseStudyPage slug={slug} />);
  if (path === "/rendered/work") return import("./WorkPage").then(({ WorkPage }) => <WorkPage />);
  if (path === "/rendered/about") return import("./AboutPage").then(({ AboutPage }) => <AboutPage />);
  if (path === "/rendered/contact") return import("./ContactPage").then(({ ContactPage }) => <ContactPage />);
  return import("./HomePage").then(({ HomePage }) => <HomePage />);
}
