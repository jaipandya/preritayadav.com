import { useSyncExternalStore } from "react";
import { wobblyLine } from "@/lib/variationSeed";
import { colors } from "@/lib/colors";

const FOOTER_LINKS = [
  { href: "/", label: "Home" },
  { href: "/contact", label: "Contact" },
];

/** Room for the wobble of the line above the footer. */
const LINE_H = 6;

const noUpdates = () => () => {};

export function Footer() {
  // The page is built once and can be read in a later year: start from the year it was built, then show the real one.
  const year = useSyncExternalStore(noUpdates, () => new Date().getFullYear(), () => __BUILD_YEAR__);
  const linePath = wobblyLine("footer-hr", 0, LINE_H / 2, 520, LINE_H / 2, 1.5);

  const linkStyle: React.CSSProperties = {
    fontFamily: "'Loranthus', sans-serif",
    fontSize: 12,
    color: colors.ink,
    textDecoration: "none",
    opacity: 0.6,
    transition: "opacity 0.15s",
  };

  return (
    <footer
      style={{
        flexShrink: 0,
        position: "relative",
        padding: "6px 16px 10px",
        pointerEvents: "auto",
        background: colors.paper,
      }}
    >
      {/* The line hangs over the end of the canvas, with paper only below it, so the page runs right up to the line. */}
      <svg
        width="100%"
        height={LINE_H}
        viewBox={`0 0 520 ${LINE_H}`}
        preserveAspectRatio="none"
        aria-hidden="true"
        style={{ display: "block", position: "absolute", left: 0, bottom: "100%", marginBottom: -1, pointerEvents: "none" }}
      >
        <path d={`${linePath} V${LINE_H} H0 Z`} fill={colors.paper} />
        <path d={linePath} fill="none" stroke={colors.softLine} strokeWidth={1} vectorEffect="non-scaling-stroke" />
      </svg>

      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          paddingTop: 6,
        }}
      >
        <span
          style={{
            fontFamily: "'Loranthus', sans-serif",
            fontSize: 11,
            color: colors.ink,
            opacity: 0.6,
          }}
        >
          &copy; {year} Prerita Yadav
        </span>

        <nav style={{ display: "flex", gap: 12 }}>
          {FOOTER_LINKS.map((link) => (
            <a
              key={link.label}
              href={link.href}
              style={linkStyle}
              onMouseEnter={(e) => { e.currentTarget.style.opacity = "1"; }}
              onMouseLeave={(e) => { e.currentTarget.style.opacity = "0.6"; }}
            >
              {link.label}
            </a>
          ))}
        </nav>
      </div>
    </footer>
  );
}
