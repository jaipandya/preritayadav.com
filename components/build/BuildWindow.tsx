import { useCallback, useEffect, useRef } from "react";
import { STOP_LINES } from "@/lib/buildLog";
import { dismissBuild, hideBuild, stopBuild, type BuildPhase, type BuildSnapshot } from "@/lib/buildSession";
import "./build.css";

const STATUS_TEXT: Record<BuildPhase, string> = {
  idle: "",
  running: "Building...",
  stopping: "Stopping...",
  stopped: "Stopped",
  done: "Ready",
};

function lineColor(line: string): string | undefined {
  if (line.startsWith("■")) return "var(--b-red)";
  if (line === "^C") return "var(--b-bright)";
  if (line.startsWith("✓ Build") || line.startsWith("✓ 13 pages")) return "var(--b-gold)";
  if (line.startsWith("  ✓")) return "var(--b-green)";
  if (line.startsWith("  →") || line.startsWith("  [")) return "var(--b-blue)";
  if (line.startsWith("  font-") || line.startsWith("  palette") || line.startsWith("    --r-") || line.startsWith("    sans:") || line.startsWith("    mono:")) return "var(--b-sand)";
  if (line.startsWith("$") || line.startsWith("  ○")) return "var(--b-dim)";
  if (line.startsWith("▸")) return "var(--b-bright)";
  if (line.startsWith("  ƒ") || line.startsWith("  ●")) return "var(--b-blue)";
  return undefined;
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
          maxWidth: 640,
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
            <span style={{ color: "var(--b-dim)", fontSize: 11, marginLeft: 4 }}>
              build: preritayadav.com
            </span>
          </div>
          <span style={{ color: halted ? "var(--b-red-dark)" : "var(--b-gold)", fontSize: 11, fontWeight: 600 }}>
            {Math.round(progress)}%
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

        {/* Terminal output — fixed height, scrolls to bottom */}
        <div
          ref={scrollRef}
          className="build-terminal-scroll"
          style={{
            flex: 1,
            overflowY: "auto",
            overflowX: "hidden",
            padding: "12px 16px",
          }}
        >
          {lines.map((line, i) => (
            <div
              key={i}
              style={{
                opacity: line === "" ? 0 : 1,
                height: line === "" ? 6 : "auto",
                whiteSpace: "pre-wrap",
                wordBreak: "break-word",
                color: lineColor(line),
                fontWeight: line.startsWith("▸") || line.startsWith("✓") || line.startsWith("■") || line === "^C" ? 600 : 400,
              }}
            >
              {line}
            </div>
          ))}
          {live && lines.length > 0 && (
            <span
              style={{
                display: "inline-block",
                width: 7,
                height: 14,
                background: "var(--b-gold)",
                marginLeft: 2,
                verticalAlign: "text-bottom",
                animation: "blink 1s step-end infinite",
              }}
            />
          )}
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
              <button ref={actionRef} className="build-btn build-btn-primary" onClick={onVisit}>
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
