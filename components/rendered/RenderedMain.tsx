import type { ReactNode } from "react";
import { ContentGate } from "@/components/content/ContentGate";
import { Island } from "@/components/ui/Island";

/** The content of a rendered page: an island, so text edited on the canvas can replace the defaults. */
export function RenderedMain({ path, children }: { path: string; children: ReactNode }) {
  return (
    <Island path={path}>
      <ContentGate>
        <main id="main" tabIndex={-1}>
          <div className="r-col">{children}</div>
        </main>
      </ContentGate>
    </Island>
  );
}
