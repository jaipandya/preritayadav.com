import { useSyncExternalStore } from "react";
import { wobblyLine } from "@/lib/variationSeed";
import { sounds } from "@/lib/sounds";
import { colors } from "@/lib/colors";

const FOOTER_LINKS = [
  { href: "/", label: "Home" },
  { href: "/contact", label: "Contact" },
];

const noUpdates = () => () => {};

export function Footer() {
  // The page is built once and can be read in a later year: start from the year it was built, then show the real one.
  const year = useSyncExternalStore(noUpdates, () => new Date().getFullYear(), () => __BUILD_YEAR__);
  const linePath = wobblyLine("footer-hr", 4, 0, 520, 0, 1.5);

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
        padding: "0 16px 10px",
        pointerEvents: "auto",
        background: colors.paper,
      }}
    >
      <svg
        width="100%"
        height={12}
        viewBox="0 0 528 12"
        preserveAspectRatio="none"
        style={{ display: "block", margin: "0 auto" }}
      >
        <path d={linePath} fill="none" stroke={colors.softLine} strokeWidth={1} transform="translate(4,6)" />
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
              onClick={() => sounds.play("navigate")}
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
