import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { Act, Take } from "@/lib/cursor/types";
import { allActs, type Show } from "@/lib/cursor/show";
import { MEMORY_KEY, forget, readMemory } from "@/lib/cursor/memory";
import { Recorder } from "@/lib/cursor/recorder";
import { scenes } from "@/lib/cursor/scenes";
import { hasTake } from "@/lib/cursor/takes";
import type { Vec } from "@/lib/canvas";

const GROUPS: Array<[Act["kind"], string]> = [
  ["scene", "The ten visits"],
  ["moment", "Small moments"],
  ["reaction", "Answers to the visitor"],
  ["rare", "Rare"],
];
const HOME_OF = { home: "/", work: "/work", about: "/about", contact: "/contact", case: "/work/fitpass-partner-app" } as const;

/** Next time the page loads, it is this visit. */
function becomeVisit(visit: number) {
  const seen = scenes.slice(0, visit - 1).map((s) => s.id);
  const memory = { visits: visit - 1, lastAt: 0, sceneVisit: visit - 1, seen, test: visit > 1 ? { visit: 1, paused: true } : undefined };
  localStorage.setItem(MEMORY_KEY, JSON.stringify(memory));
  location.search = "";
}

/**
 * Play anything she can do, start at any visit, and record it for real. For Prerita and for reviewing: opens with
 * `/?rehearse`, only in `bun dev`.
 */
export default function RehearsalPanel({ show }: { show: Show }) {
  const { director, editor } = show;
  const [speed, setSpeed] = useState(1);
  const [saved, setSaved] = useState<Record<string, boolean>>({});
  const [recording, setRecording] = useState<{ act: Act; left: number } | null>(null);
  const [take, setTake] = useState<{ act: Act; take: Take } | null>(null);
  const [message, setMessage] = useState("");
  const [chat, setChat] = useState<string | null>(null);
  const [cross, setCross] = useState<Vec | null>(null);
  const recorder = useRef<Recorder | null>(null);
  const isSaved = (id: string) => saved[id] ?? hasTake(id);

  useEffect(() => {
    show.rehearse(true);
    // For scripts that check every act.
    Object.assign(window, { __show: show, __acts: allActs });
    return () => {
      show.rehearse(false);
      recorder.current?.finish();
    };
  }, [show]);

  /** Bring the place of the act into view. */
  const goTo = (act: Act) => {
    const name = [act.anchor].flat().find((n) => director.has(n));
    if (!name) return;
    const camera = editor.getCamera();
    editor.setCamera({ ...camera, y: 170 / camera.z - director.box(name).y });
  };

  const play = (act: Act) => {
    if (!show.kind || (act.pages !== "any" && !act.pages.includes(show.kind))) {
      location.assign(`${HOME_OF[(act.pages as Array<keyof typeof HOME_OF>)[0]]}?rehearse`);
      return;
    }
    goTo(act);
    show.play(act);
  };

  const record = (act: Act) => {
    goTo(act);
    show.suspend(true);
    setTake(null);
    setMessage(act.brief);
    setRecording({ act, left: 3 });
  };

  useEffect(() => {
    if (!recording || recording.left < 0) return;
    const timer = setTimeout(() => {
      if (recording.left === 1) {
        const { act } = recording;
        const name = [act.anchor].flat().find((n) => director.has(n)) ?? "visitor";
        const { width, height, x, y } = editor.getViewportScreenBounds();
        const middle = editor.screenToPage({ x: x + width / 2, y: y + height / 2 });
        setCross(name === "visitor" ? middle : null);
        recorder.current = new Recorder(editor, act.id, name, name === "visitor" ? middle : director.originOf(name));
        editor.setCurrentTool("select");
      }
      setRecording({ ...recording, left: recording.left === 1 ? -1 : recording.left - 1 });
    }, 800);
    return () => clearTimeout(timer);
  }, [recording, director, editor]);

  const stop = () => {
    if (!recording || !recorder.current) return;
    const done = recorder.current.finish();
    recorder.current = null;
    show.suspend(false);
    setCross(null);
    setChat(null);
    setTake({ act: recording.act, take: done });
    setRecording(null);
    setMessage("Watch it, then save it or do it again.");
  };

  // "/" talks, like the cursor chat of a design tool.
  const isRecording = recording?.left === -1;
  useEffect(() => {
    if (!isRecording) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "/" || editor.getEditingShapeId() || (e.target as Element).closest?.("input, textarea")) return;
      e.preventDefault();
      setChat("");
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [isRecording, editor]);

  const watchTake = () => {
    if (!take) return;
    show.play({ ...take.act, id: `${take.act.id}-preview`, after: undefined, perform: (d) => d.play(take.take) });
  };

  const store = async (method: "PUT" | "DELETE", act: Act, body?: string) => {
    const { ok } = await fetch(`/__takes/${act.id}`, { method, body });
    setMessage(ok ? (method === "PUT" ? "Saved. It plays instead of the written version now." : "Removed. The written version is back.") : "That did not work. Nothing was changed.");
    if (ok) setSaved({ ...saved, [act.id]: method === "PUT" });
    if (ok && method === "PUT") setTake(null);
  };

  const crossAt = cross && director.stage.toScreen(cross);
  const button = "rh-button";
  return (
    <>
      {crossAt && <div className="rh-cross" style={{ left: crossAt.x, top: crossAt.y }}>+</div>}
      {createPortal(<aside className="rh-panel" aria-label="Rehearsal">
        <h2>Rehearsal</h2>
        <p>{message || "Only you see this. Play anything, or record it yourself."}</p>
        {recording ? (
          <div>
            {recording.left > 0 ? <p className="rh-count">{recording.left}</p> : (
              <>
                <p>Recording. Use the normal tools. Press / to talk.</p>
                {chat !== null && (
                  <input
                    className="rh-chat"
                    aria-label="Say something"
                    placeholder="Say something"
                    ref={(input) => input?.focus()}
                    value={chat}
                    onChange={(e) => {
                      setChat(e.target.value);
                      recorder.current?.say(e.target.value);
                    }}
                    onKeyDown={(e) => {
                      e.stopPropagation();
                      if (e.key !== "Enter" && e.key !== "Escape") return;
                      recorder.current?.say("");
                      setChat(null);
                    }}
                  />
                )}
                <button className={button} onClick={stop}>Stop recording</button>
              </>
            )}
          </div>
        ) : take ? (
          <div className="rh-row">
            <button className={button} onClick={watchTake}>Watch</button>
            <button className={button} onClick={() => void store("PUT", take.act, JSON.stringify(take.take))}>Save</button>
            <button className={button} onClick={() => record(take.act)}>Again</button>
            <button className={button} onClick={() => { setTake(null); setMessage(""); }}>Discard</button>
          </div>
        ) : (
          <>
            <div className="rh-row">
              <label>
                See the site as visit{" "}
                <select value="" onChange={(e) => becomeVisit(Number(e.target.value))}>
                  <option value="" disabled>...</option>
                  {[...scenes, null].map((_, i) => <option key={i} value={i + 1}>{i + 1}</option>)}
                </select>
              </label>
              <button className={button} onClick={() => { const next = speed === 1 ? 3 : 1; show.setSpeed(next); setSpeed(next); }}>Speed {speed}x</button>
              <button className={button} onClick={() => { forget(); setMessage("Forgotten. The next page load is the first visit."); }}>Forget visits</button>
            </div>
            <p>Visits so far: {readMemory().visits}. Now: {show.current?.title ?? "nothing"} ({show.machine.state})</p>
            {GROUPS.map(([kind, title]) => (
              <section key={kind}>
                <h3>{title}</h3>
                <ul>
                  {allActs.filter((a) => a.kind === kind).map((act) => {
                    const here = !!show.kind && (act.pages === "any" || act.pages.includes(show.kind));
                    return (
                      <li key={act.id} data-act={act.id}>
                        <span>{act.title}{!here && ` (on the ${(act.pages as string[])[0]} page)`}{isSaved(act.id) && " ● yours"}</span>
                        <span className="rh-row">
                          <button className={button} onClick={() => play(act)}>{here ? "Play" : "Go"}</button>
                          {here && <button className={button} onClick={() => record(act)}>Record</button>}
                          {isSaved(act.id) && <button className={button} onClick={() => void store("DELETE", act)}>Remove</button>}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </section>
            ))}
          </>
        )}
      </aside>, document.body)}
      <style>{`
        .rh-panel { position: fixed; left: 12px; top: 60px; bottom: 60px; width: 300px; overflow: auto; z-index: 1000; pointer-events: auto; padding: 14px 16px; background: #fff; border: 1.5px solid #1a1a1a; border-radius: 10px; font: 14px/1.4 var(--font-loranthus); }
        .rh-panel h2 { font-size: 20px; } .rh-panel h3 { margin: 14px 0 4px; font-size: 16px; }
        .rh-panel li { padding: 7px 0; border-top: 1px solid #e0e0e0; } .rh-panel p { margin: 6px 0; }
        .rh-row { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 4px; align-items: center; }
        .rh-button { padding: 2px 10px; border: 1px solid #1a1a1a; border-radius: 6px; cursor: pointer; } .rh-button:hover { background: #f5f5f0; }
        .rh-count { font-size: 44px; } .rh-chat { width: 100%; padding: 6px 8px; margin: 6px 0; border: 1px solid #1a1a1a; border-radius: 6px; }
        .rh-panel select { border: 1px solid #1a1a1a; border-radius: 6px; padding: 2px; }
        .rh-cross { position: absolute; translate: -50% -50%; font-size: 40px; color: #c2410c; }
      `}</style>
    </>
  );
}
