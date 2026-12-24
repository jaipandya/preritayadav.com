import type { ReactNode } from "react";
import { colors } from "@/lib/colors";
import { presence } from "@/lib/cursorContent";

/** A cursor with its point at the top left corner: an arrow, or what she is holding. */
export function CursorArrow({ color, tool }: { color: string; tool: "arrow" | "pencil" | "eraser" }) {
  return (
    <svg className="pc-arrow" data-tool={tool} width="24" height="24" viewBox="0 0 24 24" fill={color} stroke={colors.paper} strokeWidth="1.5" strokeLinejoin="round" aria-hidden="true">
      {tool === "arrow" && <path d="M1.5 1.5 L7 19 L10.5 11.5 L18 8 Z" />}
      {tool === "pencil" && <path d="M1.5 22.5 L3.5 15 L15.5 3 L21 8.5 L9 20.5 Z" />}
      {tool === "eraser" && <path d="M2 17 L13 5 L21 12 L11 22 L6 22 Z" />}
    </svg>
  );
}

/** The name at a cursor. It grows into a speech bubble when there is something to say. */
export function CursorTag({ color, name, bubble, children }: { color: string; name: string; bubble?: string; children?: ReactNode }) {
  return (
    <div className="pc-tag" data-talking={bubble ? "" : undefined} style={{ background: color }}>
      <span aria-hidden="true">
        <b>{name}</b>
        {bubble && <span className="pc-bubble">{bubble}</span>}
      </span>
      {name === presence.name && children}
    </div>
  );
}
