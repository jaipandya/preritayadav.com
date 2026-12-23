import { colors } from "@/lib/colors";
import { contactSketchNote, socials } from "@/lib/contactContent";
import { wobblyLine, wobblyRect } from "@/lib/variationSeed";

/** The size it is drawn at. It scales with its frame. */
const W = 518;
const H = 222;

const LEFT = 134;
const COLUMN = 250;
const FIRST_ROW = 118;
const ROW = 26;

/**
 * Wireframe of the finished contact page (components/rendered/pages/ContactPage.tsx): the floating bar, a title, two lines
 * of text, then the email row and one row for each social link. Decoration only, the page around it has the real links.
 */
export function ContactSketch() {
  const rows = ["email", ...socials.map((s) => s.label)];
  const text = (seed: string, x: number, y: number, length: number, thickness = 3) => (
    <path d={wobblyLine(`contact-sketch-${seed}`, x, y, x + length, y, 1.5)} stroke={colors.softLine} strokeWidth={thickness} />
  );
  const box = (seed: string, x: number, y: number, w: number, h: number) => (
    <path d={wobblyRect(`contact-sketch-${seed}`, w, h, 2)} transform={`translate(${x} ${y})`} />
  );

  return (
    <svg
      width="100%"
      height="100%"
      viewBox={`0 0 ${W} ${H}`}
      fill="none"
      stroke={colors.ink}
      strokeWidth={1.1}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      style={{ display: "block" }}
    >
      {box("bar", LEFT, 12, COLUMN, 24)}
      {[12, 46, 80].map((x) => <g key={x}>{text(`bar-${x}`, LEFT + x, 24, 22)}</g>)}
      {text("bar-cta", LEFT + 198, 24, 38)}

      {text("title", LEFT + 3, 58, 118, 8)}
      {text("sub-1", LEFT + 1, 78, 204)}
      {text("sub-2", LEFT + 1, 90, 138)}

      {rows.map((name, i) => {
        const y = FIRST_ROW + i * ROW;
        return (
          <g key={name}>
            {box(name, LEFT, y - 9, 18, 18)}
            {text(`${name}-1`, LEFT + 30, y - 4, 44 + ((i * 17) % 30))}
            {text(`${name}-2`, LEFT + 30, y + 5, 96 + ((i * 31) % 40), 2)}
            {i === 0 ? (
              // The email row has a copy button, the others an arrow out.
              <>
                <rect x={LEFT + 236} y={y - 6} width={8} height={9} rx={1.5} />
                <path d={`M ${LEFT + 233} ${y - 2} v 8 h 7`} />
              </>
            ) : (
              <path d={`M ${LEFT + 236} ${y + 4} l 7 -7 m -5.5 0 h 5.5 v 5.5`} />
            )}
          </g>
        );
      })}

      <text fill={colors.ink} stroke="none" fontSize={15} textAnchor="middle" transform="translate(454 92) rotate(-5)">
        {contactSketchNote.map((line, i) => <tspan key={line} x={0} y={i * 18}>{line}</tspan>)}
      </text>
      <path d="M 446 124 C 440 144 422 152 398 150 M 405 144 L 397 150 L 405 156" />
    </svg>
  );
}
