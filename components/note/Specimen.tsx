import { useRef, useState, type CSSProperties } from "react";
import { STYLE_LOGS } from "@/lib/buildLogStyles";
import { STYLE_IDS, type StyleId } from "@/lib/builtStyles";
import { fill, note, specimens } from "@/lib/noteContent";
import { baselineOf, inkOf, type Ink } from "./measure";
import { useMeasured } from "./useMeasured";

export const px = (n: number) => `${Math.round(n)}px`;
/** Small distances, where a rounded number would say nothing. */
export const finePx = (n: number) => `${n.toFixed(1).replace(/\.0$/, "")}px`;

/** The typeface, weight and tracking a style gives its headline. */
export function specimenStyle(id: StyleId): CSSProperties {
  const { weight, stretch, tracking, wide } = specimens[id];
  const { font, ink } = STYLE_LOGS[id].look;
  // Its paper, or for the loud one its red band.
  const page = STYLE_LOGS[id].contrast.on;
  const family = id === "blush" ? "--font-young" : font;
  return { "--face": `var(${family})`, "--weight": weight, "--stretch": stretch ?? "100%", "--track": `${tracking}em`, "--page": page, "--ink": ink, "--fit": (0.995 / wide[0]).toFixed(4), "--fit-word": (0.985 / wide[1]).toFixed(4) } as CSSProperties;
}

type Lines = Ink & { base: number };

/** The headline over the whole width, with the lines a type designer draws, at the heights this font really has. */
export function Specimen({ style, yours, onChoose }: { style: StyleId; yours: boolean; onChoose: (id: StyleId) => void }) {
  const box = useRef<HTMLDivElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const [lines, setLines] = useState<Lines>();

  useMeasured(
    box,
    () => {
      const el = title.current;
      const ink = el && inkOf(el, note.headline[0]);
      if (ink) setLines({ ...ink, base: baselineOf(el) - box.current!.getBoundingClientRect().top });
    },
    [style]
  );

  const at = (y: number) => ({ top: y });
  return (
    <header className="n-stage" data-style-shown={style} style={specimenStyle(style)}>
      <div className="n-specimen" ref={box}>
        <h1 ref={title} className="n-headline" style={{ marginLeft: lines ? -lines.side : undefined }}>
          {note.headline.split(" ").map((word, i) => <span key={word}>{i > 0 && " "}{word}</span>)}
        </h1>
        {lines && (
          <div className="n-lines" aria-hidden="true" key={style}>
            <i style={at(lines.base - lines.cap)} />
            <i style={at(lines.base - lines.x)} />
            <i style={at(lines.base)} />
            <i className="n-margin" />
            <span className="n-hand" style={at(lines.base - lines.cap)}>{fill(note.lines.cap, { n: px(lines.cap) })}</span>
            <span className="n-hand" style={at(lines.base - lines.x)}>{fill(note.lines.x, { n: px(lines.x) })}</span>
            <span className="n-hand" style={at(lines.base)}>{note.lines.base}</span>
          </div>
        )}
      </div>
      <div className="n-remarks">
        {lines && (
          <>
            <p className="n-hand">{fill(lines.side < 0 ? note.lines.right : note.lines.left, { n: finePx(Math.abs(lines.side)) })}</p>
            <p className="n-hand">{fill(note.lines.over, { n: finePx(lines.over) })}</p>
          </>
        )}
      </div>
      <div className="n-choose">
        <p id="n-choose">{note.chooser}</p>
        <div role="group" aria-labelledby="n-choose">
          {STYLE_IDS.map((id) => (
            <button key={id} type="button" aria-pressed={id === style} onClick={() => onChoose(id)}>
              {specimens[id].name}
            </button>
          ))}
        </div>
        {yours && <p className="n-yours">{note.yours}</p>}
      </div>
    </header>
  );
}
