import { useEffect, useRef, useState } from "react";
import { Img } from "@/components/ui/Img";
import { Island } from "@/components/ui/Island";
import { STYLE_LOGS } from "@/lib/buildLogStyles";
import { STYLE_IDS, type StyleId } from "@/lib/builtStyles";
import { readLastRun, type LastRun } from "@/lib/builtSite/store";
import { contrast } from "@/lib/contrast";
import { drawingSrc } from "@/lib/drawings";
import { fill, note } from "@/lib/noteContent";
import { workItems } from "@/lib/workData";
import { ByEye } from "./ByEye";
import { Grid } from "./Grid";
import { LastBuild } from "./LastBuild";
import { standOnGrid } from "./measure";
import { Specimen, specimenStyle } from "./Specimen";
import { useMeasured } from "./useMeasured";

/** Long enough to break into three lines, which is what a headline needs to go wrong. */
const sampleHeadline = workItems.find((item) => item.slug === "fitpass-partner-app")!.title;

/** The note at /api. All of its words are in lib/noteContent.ts. `files` is how many the API has. */
export function NotePage({ files }: { files: number }) {
  const root = useRef<HTMLElement>(null);
  // `null` until this browser was asked, so the server and the first paint agree.
  const [run, setRun] = useState<LastRun | undefined | null>(null);
  const [style, setStyle] = useState<StyleId>("quiet");
  useEffect(() => {
    const last = readLastRun();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- only the browser knows, and only once
    setRun(last);
    if (last) setStyle(last.style);
  }, []);
  useMeasured(root, () => standOnGrid(root.current!), [run, style]);

  return (
    <Island path="/api">
      <main className="n-page" ref={root}>
        <Specimen style={style} yours={run?.style === style} onChoose={setStyle} />

        <section className="n-section n-letter">
          <p className="n-lead">{note.lead}</p>
          <div>
            <h2>{note.truth.title}</h2>
            {note.truth.text.map((text) => <p key={text} className="n-text">{text}</p>)}
          </div>
          <Img src={drawingSrc("desk")} alt="" width={560} height={359} sizes="(max-width: 860px) 100vw, 560px" className="n-desk" />
        </section>

        <section className="n-section">
          <h2>{note.build.title}</h2>
          <LastBuild run={run} />
        </section>

        <section className="n-section">
          <h2>{note.eye.title}</h2>
          <ByEye headline={sampleHeadline} />
        </section>

        <section className="n-section">
          <h2>{note.colour.title}</h2>
          <p className="n-text">{note.colour.intro}</p>
        </section>
        <ul className="n-colours">
          {STYLE_IDS.map((id) => {
            const { from, to, on } = STYLE_LOGS[id].contrast;
            return (
              <li key={id} style={{ ...specimenStyle(id), background: on, color: to }}>
                {[from, to].map((colour, i) => (
                  <p key={colour}>
                    <b style={{ color: colour }}>{contrast(colour, on).toFixed(1)}</b>
                    <small>{colour} {i === 0 ? note.colour.before : note.colour.after}</small>
                  </p>
                ))}
              </li>
            );
          })}
        </ul>

        <section className="n-section n-pair">
          <div>
            <h2>{note.grid.title}</h2>
            <p className="n-text">{note.grid.text}</p>
            <Grid root={root} />
          </div>
          <div>
            <h2>{note.cost.title}</h2>
            <p className="n-text">{fill(note.cost.text, { files })}</p>
          </div>
        </section>

        <footer className="n-section n-end">
          <Img src={drawingSrc("face")} alt="" width={160} height={151} sizes="160px" />
          <p>{note.end.text}</p>
          <a href={note.end.cta.href}>{note.end.cta.label}</a>
          <span className="n-name">{note.end.name}</span>
        </footer>
      </main>
    </Island>
  );
}
