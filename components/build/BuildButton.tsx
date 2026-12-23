import { useCallback, useRef, useState, useSyncExternalStore } from "react";
import { clearBuilt, isBuilt, subscribeBuildFlag } from "@/lib/buildFlag";
import { useBuildSession, type BuildPhase } from "@/lib/buildSession";
import { colors } from "@/lib/colors";
import { runBuild } from "@/lib/runBuild";
import { usePathname } from "@/lib/navigation";
import { renderedPath } from "@/lib/renderedPath";
import { buildHint, buildMenu, lastBuild } from "@/lib/sketchChrome";
import { useDismiss } from "@/lib/useDismiss";

function BuildSpinner({ size }: { size: number }) {
  // Same box as the icons, so swapping them never changes the button's height.
  return (
    <span style={{ width: size, height: size, display: "inline-flex", alignItems: "center", justifyContent: "center", flex: "none" }} aria-hidden="true">
      <span className="build-button-spinner" />
    </span>
  );
}

function BuildCheck({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 14 14" fill="none" stroke={colors.ink} strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M2.5 7.5l3 3 6-6.5" />
    </svg>
  );
}

function buttonText(phase: BuildPhase, progress: number, variant: "floating" | "inline") {
  const pct = `${Math.round(progress)}%`;
  switch (phase) {
    case "running":
      return variant === "floating" ? `Building ${pct}` : pct;
    case "stopping":
      return "Stopping...";
    case "stopped":
      return variant === "floating" ? "Build stopped" : "Stopped";
    case "done":
      return variant === "floating" ? "Build ready" : "Ready";
    default:
      return "Build";
  }
}

function buttonDescription(phase: BuildPhase, progress: number) {
  switch (phase) {
    case "running":
      return `Build running, ${Math.round(progress)} percent. Show build output`;
    case "stopping":
      return "Build is stopping. Show build output";
    case "stopped":
      return "Build stopped. Show build output";
    case "done":
      return "Build ready. Show build output";
    default:
      return buildHint;
  }
}

/**
 * Starts a build, or, while one is running or finished, brings its window back. The label follows the build.
 * Once a build is finished, the last one can be opened or cleared: from the bubble on hover, or from a menu where there is
 * no hover (phones and tablets) or no room for the bubble (the address bar).
 * The modal itself is `BuildOverlayHost`.
 */
export function BuildButton({
  variant = "floating",
  className = "",
}: {
  variant?: "floating" | "inline";
  className?: string;
}) {
  const snap = useBuildSession();
  const { phase, progress } = snap;
  const idle = phase === "idle";
  const busy = phase === "running" || phase === "stopping";

  const built = useSyncExternalStore(subscribeBuildFlag, isBuilt, () => false);
  const hasLastBuild = built && idle;

  const wrapRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const closeMenu = useCallback(() => setMenuOpen(false), []);
  const showMenu = menuOpen && hasLastBuild;
  useDismiss(wrapRef, showMenu, closeMenu);

  const build = () => {
    setMenuOpen(false);
    runBuild(buttonRef.current);
  };
  const clear = () => {
    setMenuOpen(false);
    clearBuilt();
    // The control that was pressed is gone now.
    buttonRef.current?.focus({ preventScroll: true });
  };
  const handleClick = () => {
    const usesMenu = variant === "inline" || window.matchMedia("(hover: none)").matches;
    if (hasLastBuild && usesMenu) setMenuOpen(!showMenu);
    else build();
  };

  const iconSize = variant === "floating" ? 14 : 12;

  const button = (
    <button
      ref={buttonRef}
      className="build-button"
      data-phase={phase}
      data-variant={variant}
      onClick={handleClick}
      data-sound="switch"
      aria-label={buttonDescription(phase, progress)}
      aria-expanded={showMenu || undefined}
      // The floating button has its own bubble. The small one sits in the address bar, with no room for it.
      title={variant === "inline" ? buttonDescription(phase, progress) : undefined}
      style={variant === "floating" ? {
        display: "flex",
        // Compact while idle. It widens once when a build starts, to fit the longest label ("Build stopped"),
        // and keeps that width until the build is dismissed. Content is left aligned, so changing text moves nothing.
        width: idle ? 90 : 146,
        height: 38,
        boxSizing: "border-box",
        justifyContent: "flex-start",
        whiteSpace: "nowrap",
        alignItems: "center",
        gap: 7,
        fontFamily: "'Loranthus', sans-serif",
        fontSize: 13,
        fontVariantNumeric: "tabular-nums",
        color: colors.ink,
        background: colors.paper,
        border: `1.5px solid ${colors.ink}`,
        borderRadius: 8,
        padding: "0 14px",
        cursor: "pointer",
        transition: "background 0.15s, transform 0.15s, box-shadow 0.15s, width 0.2s ease",
        boxShadow: "0 2px 8px rgba(0,0,0,0.08)",
      } : {
        display: "flex",
        // Same rule: one widening when a build starts (wide enough for "Stopping..."), then no change.
        width: idle ? 60 : 84,
        boxSizing: "border-box",
        justifyContent: "flex-start",
        whiteSpace: "nowrap",
        flexShrink: 0,
        alignItems: "center",
        gap: 5,
        height: "100%",
        padding: "0 8px",
        border: "none",
        borderLeft: `1px solid ${colors.ink}`,
        background: colors.paper,
        color: colors.ink,
        fontSize: 11,
        fontVariantNumeric: "tabular-nums",
        fontFamily: "'Loranthus', sans-serif",
        cursor: "pointer",
        borderTopRightRadius: 2,
        borderBottomRightRadius: 2,
        transition: "background 0.15s, width 0.2s ease",
        pointerEvents: "auto",
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.background = colors.hover;
        if (variant === "floating") {
          e.currentTarget.style.transform = "translateY(-1px)";
          e.currentTarget.style.boxShadow = "0 4px 16px rgba(0,0,0,0.12)";
        }
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.background = colors.paper;
        if (variant === "floating") {
          e.currentTarget.style.transform = "translateY(0)";
          e.currentTarget.style.boxShadow = "0 2px 8px rgba(0,0,0,0.08)";
        }
      }}
    >
      {busy ? (
        <BuildSpinner size={iconSize} />
      ) : phase === "done" ? (
        <BuildCheck size={iconSize} />
      ) : (
        <svg width={iconSize} height={iconSize} viewBox="0 0 14 14" fill="none" stroke={colors.ink} strokeWidth={1.3} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="1.5" y="3" width="11" height="8.5" rx="1" />
          <path d="M4.5 6l2 1.5-2 1.5" />
          <path d="M8 9h2" />
          <path d="M1.5 5.5h11" />
        </svg>
      )}
      <span>{buttonText(phase, progress, variant)}</span>
    </button>
  );

  return (
    <div ref={wrapRef} className={`${variant === "floating" ? "build-float" : "build-inline"} ${className}`}>
      {button}
      {showMenu ? (
        <BuildMenu onBuild={build} onClear={clear} />
      ) : (
        variant === "floating" && <BuildBubble description={buttonDescription(phase, progress)} hasLastBuild={hasLastBuild} onClear={clear} />
      )}
    </div>
  );
}

/** Opens on a tap on Build, where hover is no help. */
function BuildMenu({ onBuild, onClear }: { onBuild: () => void; onClear: () => void }) {
  return (
    <div className="build-menu">
      <button type="button" data-sound="switch" onClick={onBuild}>{buildMenu.again}</button>
      <a href={renderedPath(usePathname())}>{buildMenu.open}</a>
      <button type="button" data-sound="crush" onClick={onClear}>{buildMenu.clear}</button>
    </div>
  );
}

/** Opens over the Build button on hover and keyboard focus: what the button does, and what to do with the last build. */
function BuildBubble({ description, hasLastBuild, onClear }: { description: string; hasLastBuild: boolean; onClear: () => void }) {
  const pathname = usePathname();

  return (
    <div className="build-bubble">
      <div>
        {/* The button's own label says this to screen readers. */}
        <p aria-hidden="true">{description}</p>
        {hasLastBuild && (
          <p className="build-bubble-last">
            {lastBuild.label}{" "}
            <a href={renderedPath(pathname)}>{lastBuild.open}</a>
            <button type="button" data-sound="crush" onClick={onClear}>{lastBuild.clear}</button>
          </p>
        )}
      </div>
    </div>
  );
}
