import { useEffect, useRef, useState } from "react";
import type { Field } from "@/lib/caseStudySections";
import { sectionIndexLabel } from "@/lib/renderedChrome";
import { Content } from "./Content";

/** The address of a section on the page, for the links here and the `id` of the section itself. */
export const sectionAnchor = (id: string) => `section-${id}`;

/** A section is being read once its top is this far down the window: just under where a link here puts it. */
const READING_LINE = 160;

/** The sections of a case study, in the left margin on wide screens. Marks the one being read; each is a link to it. */
export function SectionIndex({ sections }: { sections: { id: string; heading: Field }[] }) {
  const ids = sections.map((s) => s.id).join(" ");
  const [current, setCurrent] = useState(sections[0]?.id);
  // The section picked here stays marked until the visitor scrolls on: near the end of a page it may not reach the top.
  const picked = useRef<{ id: string; y?: number } | null>(null);

  useEffect(() => {
    const all = ids.split(" ");
    const update = () => {
      if (picked.current) {
        picked.current.y ??= window.scrollY;
        if (Math.abs(window.scrollY - picked.current.y) < 2) return;
        picked.current = null;
      }
      // Over the last stretch the line moves down to the bottom of the window, so the last sections get their turn.
      const left = document.documentElement.scrollHeight - window.innerHeight - window.scrollY;
      const line = Math.max(READING_LINE, window.innerHeight - left);
      const passed = all.filter((id) => (document.getElementById(sectionAnchor(id))?.getBoundingClientRect().top ?? Infinity) <= line);
      setCurrent(passed.at(-1) ?? all[0]);
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [ids]);

  return (
    <nav className="r-index" aria-label={sectionIndexLabel}>
      <ul>
        {sections.map(({ id, heading }) => (
          <li key={id}>
            <a
              href={`#${sectionAnchor(id)}`}
              aria-current={id === current ? "location" : undefined}
              onClick={() => {
                picked.current = { id };
                setCurrent(id);
              }}
            >
              <Content k={heading.key} fallback={heading.fallback} />
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
