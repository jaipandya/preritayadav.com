import { useState } from "react";
import { variantOf } from "@/lib/builtSite/routes";
import type { LastRun } from "@/lib/builtSite/store";
import { fill, note } from "@/lib/noteContent";

const { build } = note;
const seconds = (ms: number) => (ms / 1000).toFixed(1);
const size = (bytes: number) => (bytes < 1000 ? `${bytes} B` : `${(bytes / 1000).toFixed(1)} KB`);

/** How long at least one file was on its way. Many come at the same time, so adding them up would count that time twice. */
export function networkTime(requests: { at: number; took: number }[]) {
  let total = 0;
  let end = 0;
  for (const { at, took } of [...requests].sort((a, b) => a.at - b.at)) {
    total += Math.max(0, at + took - Math.max(at, end));
    end = Math.max(end, at + took);
  }
  return total;
}

/** The visitor's own last build: every line of the log and every request, where it was in time. `run` is null until it was looked up. */
export function LastBuild({ run }: { run: LastRun | undefined | null }) {
  const [picked, setPicked] = useState<number>();
  if (!run) {
    return (
      <div className="n-empty">
        {run === undefined && (
          <>
            <p>{build.empty}</p>
            <a href="/">{build.start}</a>
          </>
        )}
      </div>
    );
  }
  const { requests, lines, took } = run;
  const network = networkTime(requests);
  const place = (at: number, length: number) => ({ left: `${(at / took) * 100}%`, width: `max(2px, ${(length / took) * 100}%)` });
  const shown = picked === undefined ? undefined : requests[picked];
  const id = variantOf(run.id) ? run.id : undefined;
  const marks = Array.from({ length: Math.floor(took / 5000) + 1 }, (_, i) => i * 5000);

  return (
    <>
      <p className="n-text">{fill(build.summary, { total: seconds(took), files: requests.length, network: seconds(network) })}</p>
      <figure className="n-chart" onPointerLeave={() => setPicked(undefined)}>
        <div className="n-axis" aria-hidden="true">
          {marks.map((ms) => (
            <span key={ms} style={{ left: `${(ms / took) * 100}%` }}>{ms / 1000}s</span>
          ))}
        </div>
        <p className="n-label">{build.said}</p>
        <div className="n-said" aria-hidden="true">
          {lines.map((line, i) => (
            <i key={i} data-kind={line.kind} style={place(line.at, (lines[i + 1]?.at ?? took) - line.at)} />
          ))}
        </div>
        <p className="n-label">{build.asked}</p>
        <div className="n-asked" aria-hidden="true">
          {marks.slice(1).map((ms) => (
            <b key={ms} style={{ left: `${(ms / took) * 100}%` }} />
          ))}
          {requests.map((request, i) => (
            <div key={i} data-picked={i === picked ? "" : undefined} onPointerEnter={() => setPicked(i)} onPointerDown={() => setPicked(i)}>
              <i style={place(request.at, request.took)} />
              <span style={request.at / took > 0.6 ? { right: `calc(${100 - (request.at / took) * 100}% + 8px)` } : { left: `calc(${((request.at + request.took) / took) * 100}% + 10px)` }}>{request.path}</span>
            </div>
          ))}
        </div>
        <p className="n-readout" aria-hidden="true">{shown ? `${shown.path}, ${size(shown.bytes)}, ${shown.took} ms` : build.hint}</p>
        <p className="n-label">{build.together}</p>
        <div className="n-together" aria-hidden="true">
          <i style={place(0, network)} />
          <span style={{ left: `max(2px, ${(network / took) * 100}%)` }}>{seconds(network)}s</span>
        </div>
      </figure>
      <details className="n-table">
        <summary>{build.table}</summary>
        <div>
          <table>
            <thead>
              <tr>{build.columns.map((name) => <th key={name} scope="col">{name}</th>)}</tr>
            </thead>
            <tbody>
              {requests.map((r, i) => (
                <tr key={i}>
                  <td>{r.path}</td>
                  <td>{seconds(r.at)} s</td>
                  <td>{r.took} ms</td>
                  <td>{size(r.bytes)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
      {id && (
        <p className="n-id">
          <span className="n-id-text">
            run_<b>{id[4]}</b><span>{id.slice(5)}</span>
          </span>
          <span className="n-hand">{build.letter}</span>
          <span className="n-hand">{build.rest}</span>
        </p>
      )}
    </>
  );
}
