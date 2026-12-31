import { useRef, useState } from "react";
import { fill, note } from "@/lib/noteContent";
import { inkOf } from "./measure";
import { finePx, px } from "./Specimen";
import { useMeasured } from "./useMeasured";

const { eye } = note;

/** The widths of the lines of a text, longest first, and how long the last one is next to it. */
function lastLineShare(el: HTMLElement) {
  const range = document.createRange();
  range.selectNodeContents(el);
  const widths = new Map<number, number>();
  for (const { top, width } of range.getClientRects()) widths.set(Math.round(top), (widths.get(Math.round(top)) ?? 0) + width);
  const all = [...widths.entries()].sort(([a], [b]) => a - b).map(([, width]) => width);
  return all.length > 1 ? all.at(-1)! / Math.max(...all) : 1;
}

/** Four corrections, each on a real sample, and one switch that takes them all back. */
export function ByEye({ headline }: { headline: string }) {
  const [undone, setUndone] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const [edge, spacing, ends] = [useRef<HTMLSpanElement>(null), useRef<HTMLSpanElement>(null), useRef<HTMLParagraphElement>(null)];
  const [size, setSize] = useState({ edge: 0, spacing: 0, ends: 0 });

  useMeasured(
    box,
    () => {
      const side = inkOf(edge.current!, eye.edge.sample[0][0])?.side ?? 0;
      const track = parseFloat(getComputedStyle(spacing.current!).fontSize) * 0.05;
      setSize({ edge: side, spacing: track * (eye.spacing.sample.length - 1), ends: lastLineShare(ends.current!) });
    },
    [undone]
  );

  const measures = [
    undone ? eye.undone : fill(eye.edge.measure, { n: finePx(size.edge) }),
    undone ? eye.undone : fill(eye.spacing.measure, { n: px(size.spacing) }),
    undone ? eye.corners.wrong : eye.corners.measure,
    fill(eye.ends.measure, { n: `${Math.round(size.ends * 100)}%` }),
  ];
  const samples = [
    <div key="edge" className="n-edge">
      <span ref={edge} style={{ marginLeft: undone ? 0 : -size.edge }}>{eye.edge.sample[0]}</span>
      <p>{eye.edge.sample[1]}</p>
    </div>,
    <div key="spacing" className="n-spacing"><span ref={spacing}>{eye.spacing.sample}</span></div>,
    <div key="corners" className="n-corners"><i><i /></i></div>,
    <div key="ends" className="n-ends"><p ref={ends}>{headline}</p></div>,
  ];

  return (
    <>
      <div className="n-intro">
        <p className="n-text">{eye.intro}</p>
        <button type="button" className="n-button" aria-pressed={undone} onClick={() => setUndone(!undone)}>
          {undone ? eye.redo : eye.undo}
        </button>
      </div>
      <div className="n-eye" ref={box} data-undone={undone ? "" : undefined}>
        {[eye.edge, eye.spacing, eye.corners, eye.ends].map(({ title, text }, i) => (
          <article key={title}>
            <div className="n-sample" aria-hidden="true">{samples[i]}</div>
            <h3>{title}</h3>
            <p>{text}</p>
            <p className="n-hand" aria-live="polite">{measures[i]}</p>
          </article>
        ))}
      </div>
    </>
  );
}
