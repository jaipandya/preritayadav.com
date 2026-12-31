import { useCallback, useEffect, useRef, useState } from "react";
import { STOP_LINES } from "@/lib/buildLog";
import { dismissBuild, hideBuild, stopBuild, type BuildLine, type BuildPhase, type BuildSnapshot, type BuildTool } from "@/lib/buildSession";
import { BuildPreview } from "./BuildPreview";
import "./build.css";

const STATUS_TEXT: Record<BuildPhase, string> = {
  idle: "",
  running: "Building...",
  stopping: "Stopping...",
  stopped: "Stopped",
  done: "Ready",
};

const VERBS: Record<BuildTool, string> = { read: "Read", set: "Set", turn: "Turn", write: "Write", edit: "Edit", run: "Run" };

const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Text the way a model writes it: a few letters at a time, not at an even pace. All of it at once when it is not `busy`. */
function Stream({ text, takes, busy }: { text: string; takes: number; busy: boolean }) {
  const [shown, setShown] = useState(() => (busy && !calm() ? 0 : text.length));
  const all = !busy || shown >= text.length;

  useEffect(() => {
    if (!busy || calm()) return;
    const pieces = text.match(/\s*\S{1,6}/g) ?? [];
    const waits = pieces.map((piece) => 0.4 + Math.random() + (/[.,:;]$/.test(piece) ? 1.6 : 0));
    // Finished a little early, so there is time to read the end.
    const unit = (takes * 0.72) / waits.reduce((sum, wait) => sum + wait, 0);
    let length = 0;
    let at = 0;
    const timers = pieces.map((piece, i) => {
      length += piece.length;
      at += waits[i] * unit;
      const end = length;
      return setTimeout(() => setShown(end), at);
    });
    return () => timers.forEach(clearTimeout);
  }, [text, takes, busy]);

  if (all) return <>{text}</>;
  // The rest is there but not visible, so the lines do not break anew while it is written.
  return (
    <>
      {text.slice(0, shown)}
      <span className="build-unwritten">{text.slice(shown)}</span>
    </>
  );
}

/** The file being written. Once it is done a few lines stay, with the number of lines beside its name. */
function Code({ code, takes, busy }: { code: string[]; takes: number; busy: boolean }) {
  return (
    <pre className="build-code">
      <Stream text={(busy ? code : code.slice(0, 5)).join("\n")} takes={takes} busy={busy} />
    </pre>
  );
}

/** The number of lines of a file, growing while it is written. */
function Count({ length, takes, busy }: { length: number; takes: number; busy: boolean }) {
  const [part, setPart] = useState(0);
  useEffect(() => {
    if (!busy || calm()) return;
    const start = performance.now();
    const timer = setInterval(() => setPart(Math.min(1, (performance.now() - start) / takes)), 90);
    return () => clearInterval(timer);
  }, [takes, busy]);
  return <span className="build-note">+{busy && !calm() ? Math.max(1, Math.round(length * part)) : length}</span>;
}

/** Time and tokens since the build started, counting up. */
function Meter({ snap }: { snap: BuildSnapshot }) {
  const live = snap.phase === "running";
  const [now, setNow] = useState(() => performance.now());
  useEffect(() => {
    if (!live) return;
    const timer = setInterval(() => setNow(performance.now()), 120);
    return () => clearInterval(timer);
  }, [live]);

  const last = snap.lines.at(-1);
  const at = live ? Math.max(now, snap.lineAt) : snap.lineAt;
  const part = last && live ? Math.min(1, (at - snap.lineAt) / Math.max(1, last.takes)) : 1;
  const tokens = snap.lines.reduce((sum, line) => sum + (line.tokens ?? 0) * (line === last ? part : 1), 0);
  return (
    <span className="build-meter">
      {Math.floor((at - snap.startedAt) / 1000)}s, {tokens < 1000 ? Math.round(tokens) : `${(tokens / 1000).toFixed(1)}k`} tokens
    </span>
  );
}

function Line({ line, busy }: { line: BuildLine; busy: boolean }) {
  if (line.kind in VERBS) {
    return (
      <div className="build-line build-tool" data-kind={line.kind} data-failed={(!busy && line.failed) || undefined}>
        {busy ? (
          <span className="build-spinner" aria-hidden="true" />
        ) : (
          <span className="build-tick" aria-hidden="true">{line.failed ? "✕" : "✓"}</span>
        )}
        <span className="build-verb">{VERBS[line.kind as BuildTool]}</span>
        <span className="build-target">{line.text}</span>
        {!busy && line.note && <span className="build-note">{line.kind === "turn" ? `→ ${line.note}` : line.note}</span>}
        {line.length && <Count length={line.length} takes={line.takes} busy={busy} />}
        {line.code && <Code code={line.code} takes={line.takes} busy={busy} />}
      </div>
    );
  }
  return (
    <div className={`build-line build-${line.kind}`}>
      {line.kind === "say" ? <Stream text={line.text} takes={line.takes} busy={busy} /> : line.text}
    </div>
  );
}

/**
 * The modal. Backdrop clicks do nothing: a running build ends with Stop, or goes on in the background
 * ("Run in background", the red dot or Escape) and comes back through the Build button.
 */
export function BuildWindow({
  snap,
  onVisit,
}: {
  snap: BuildSnapshot;
  onVisit: () => void;
}) {
  const { phase, lines, progress } = snap;
  const scrollRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const actionRef = useRef<HTMLButtonElement>(null);
  const live = phase === "running" || phase === "stopping";
  const halted = phase === "stopping" || phase === "stopped";

  // Hide while the build goes on, or close for good once it has ended.
  const leave = useCallback(() => {
    if (live) hideBuild();
    else dismissBuild();
  }, [live]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [lines]);

  // Focus the safe button (never Stop: a Space key-up from opening the modal would press it), and again
  // whenever the footer changes.
  useEffect(() => {
    actionRef.current?.focus({ preventScroll: true });
  }, [phase]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        leave();
        return;
      }
      if (e.key !== "Tab" || !cardRef.current) return;
      // Backdrop clicks do nothing and the page behind is inert, so keep Tab inside the dialog.
      const focusable = Array.from(cardRef.current.querySelectorAll<HTMLElement>("button:not(:disabled)"));
      if (focusable.length === 0) {
        e.preventDefault();
        return;
      }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = document.activeElement;
      if (e.shiftKey && (active === first || !cardRef.current.contains(active))) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && (active === last || !cardRef.current.contains(active))) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [leave]);

  return (
    <div
      className="p-4 md:p-6"
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 10000,
        background: "rgba(0, 0, 0, 0.6)",
        backdropFilter: "blur(8px)",
        WebkitBackdropFilter: "blur(8px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <div
        ref={cardRef}
        className="build-card"
        role="dialog"
        aria-modal="true"
        aria-label="Build output"
        style={{
          width: "100%",
          background: "var(--b-bg)",
          border: "1px solid var(--b-edge)",
          borderRadius: 10,
          overflow: "hidden",
          display: "flex",
          flexDirection: "column",
          fontFamily: "'SF Mono', 'Fira Code', 'Cascadia Code', monospace",
          color: "var(--b-text)",
          fontSize: 12,
          lineHeight: 1.55,
          boxShadow: "0 24px 80px rgba(0, 0, 0, 0.5)",
        }}
      >
        {/* Header bar */}
        <div
          style={{
            padding: "10px 16px",
            borderBottom: "1px solid var(--b-line)",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexShrink: 0,
            background: "var(--b-bar)",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div style={{ display: "flex", gap: 6, paddingLeft: 4 }}>
              <button
                className="build-dot"
                onClick={leave}
                aria-label={live ? "Hide build output (the build keeps running)" : "Close build output"}
                title={live ? "Hide (the build keeps running)" : "Close"}
              />
              <div style={{ width: 12, height: 12, borderRadius: "50%", background: "#ffbd2e" }} />
              <div style={{ width: 12, height: 12, borderRadius: "50%", background: "#27c93f" }} />
            </div>
            <span className="build-name" style={{ color: "var(--b-dim)", fontSize: 11, marginLeft: 4 }}>
              build: preritayadav.com
            </span>
          </div>
          <span style={{ display: "flex", gap: 14, fontSize: 11, fontVariantNumeric: "tabular-nums" }}>
            <Meter snap={snap} />
            <span style={{ color: halted ? "var(--b-red-dark)" : "var(--b-gold)", fontWeight: 600 }}>{Math.round(progress)}%</span>
          </span>
        </div>

        {/* Progress bar */}
        <div style={{ height: 2, background: "var(--b-line)", flexShrink: 0 }}>
          <div
            style={{
              height: "100%",
              width: `${progress}%`,
              background: halted ? "var(--b-red-dark)" : "linear-gradient(90deg, var(--b-gold), var(--b-gold-dark))",
              transition: "width 0.3s ease-out, background 0.3s",
            }}
          />
        </div>

        {/* The log, which keeps to its last line, and the page it is about */}
        <div className="build-body">
        <div
          ref={scrollRef}
          className="build-terminal-scroll"
          style={{
            flex: 1,
            overflowY: "auto",
            overflowX: "hidden",
            padding: "14px 20px 18px",
          }}
        >
          {lines.map((line, i) => (
            <Line key={i} line={line} busy={live && i === lines.length - 1} />
          ))}
        </div>
        <BuildPreview snap={snap} />
        </div>

        {/* Footer: always there. Stop while building, a disabled spinner while stopping, Close once it has ended. */}
        <div className="build-actions">
          <span className="build-status" data-status={phase}>
            {STATUS_TEXT[phase]}
          </span>
          {phase === "running" && (
            <button className="build-btn build-btn-stop" onClick={() => stopBuild(STOP_LINES)}>
              Stop build
            </button>
          )}
          {phase === "stopping" && (
            <button className="build-btn build-btn-stop" disabled aria-busy="true">
              <span className="build-spinner" aria-hidden="true" />
              Stopping...
            </button>
          )}
          {live && (
            <button ref={actionRef} className="build-btn build-btn-ghost" onClick={hideBuild}>
              Run in background
            </button>
          )}
          {phase === "stopped" && (
            <button ref={actionRef} className="build-btn build-btn-ghost" onClick={dismissBuild}>
              Close
            </button>
          )}
          {phase === "done" && (
            <>
              <button ref={actionRef} className="build-btn build-btn-primary" data-sound="page" onClick={onVisit}>
                Visit rendered page →
              </button>
              <button className="build-btn build-btn-ghost" onClick={dismissBuild}>
                Close
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
