import type { ReactNode } from "react";
import { ContentGate } from "@/components/content/ContentGate";
import { Island } from "@/components/ui/Island";

export type RenderedPage = "home" | "work" | "case" | "about" | "contact";

/**
 * The content of a rendered page: an island, so text edited on the canvas can replace the defaults.
 * `page` and `project` are there for the stylesheets (src/styles/built): the kind of page, and the slug of a case study.
 */
export function RenderedMain({ path, page, project, children }: { path: string; page: RenderedPage; project?: string; children: ReactNode }) {
  return (
    <Island path={path}>
      <ContentGate>
        <main id="main" tabIndex={-1}>
          <div className="r-col" data-page={page} data-project={project}>{children}</div>
        </main>
      </ContentGate>
    </Island>
  );
}
