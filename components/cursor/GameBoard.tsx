import { useEffect, useRef, type PointerEvent } from "react";
import { colors } from "@/lib/colors";
import { lines, presence } from "@/lib/cursorContent";
import type { Board } from "@/lib/cursor/board";
import type { Show } from "@/lib/cursor/show";
import type { Stage } from "@/lib/cursor/stage";
import { hand } from "@/lib/foley";
import { CursorArrow, CursorTag } from "./CursorArrow";
import { useFrame } from "./useFrame";

const text = lines.game;

/** Moves the page so that the sheet is in view, and zooms out if it is too large for that. True if it is. */
function bringBack(stage: Stage, board: Board): boolean {
  const { editor } = stage;
  const { width, height } = editor.getViewportScreenBounds();
  const { sheet, at, zoom } = board;
  const fit = Math.min(1, (width - 12) / sheet.w, (height - 64) / sheet.h);
  const camera = editor.getCamera();
  const z = zoom * fit;
  const into = (from: number, size: number, room: number) => Math.max(6, Math.min(room - size, from));
  const x = into((at.x + camera.x) * z, sheet.w * fit, width - 6);
  const y = into((at.y + camera.y) * z, sheet.h * fit, height - 58);
  editor.setCamera({ x: x / z - at.x, y: y / z - at.y, z });
  return fit < 1;
}

/**
 * The sheet for tic tac toe (lib/cursor/board.ts). Over the squares the visitor has a pencil. Everywhere else the page
 * works as always. The squares are buttons too, for the keyboard and screen readers.
 */
export function GameBoard({ show, board }: { show: Show; board: Board }) {
  const { stage } = show.director;
  const { editor } = stage;
  const pen = useRef<HTMLDivElement>(null);
  /** Ends the line being drawn. */
  const lift = useRef<(() => void) | null>(null);
  const shrunk = useRef(false);
  const view = useRef("");
  const ref = useFrame<HTMLDivElement>((element) => {
    // The phone was turned or the window resized: the sheet stays in view.
    const { width, height } = editor.getViewportScreenBounds();
    const now = `${width} ${height}`;
    if (view.current && view.current !== now) shrunk.current = bringBack(stage, board);
    view.current = now;
    const { x, y } = stage.toScreen(board.at);
    element.style.transform = `translate(${x}px, ${y}px) scale(${editor.getZoomLevel() / board.zoom})`;
  });
  // The sheet went away, maybe in the middle of a line, or while the page was zoomed out to fit it.
  useEffect(
    () => () => {
      lift.current?.();
      const { x, y, z } = editor.getCamera();
      if (shrunk.current && z !== board.zoom) editor.setCamera({ x, y, z: board.zoom });
    },
    [editor, board]
  );

  const place = (e: PointerEvent, shown = e.pointerType !== "touch") => {
    const { x, y } = editor.getViewportScreenBounds();
    if (!pen.current) return;
    pen.current.style.transform = `translate(${e.clientX - x}px, ${e.clientY - y}px)`;
    pen.current.dataset.shown = String(shown);
  };
  const onDown = (down: PointerEvent) => {
    // One finger or the main button. A second finger does not draw.
    if (lift.current || down.button !== 0) return;
    const pagePoint = (e: { clientX: number; clientY: number }) => editor.screenToPage({ x: e.clientX, y: e.clientY });
    if (!board.down(pagePoint(down))) return;
    hand.down("chalk", { x: down.clientX, y: down.clientY });
    // On the window, so a line goes on when the hand leaves the squares. (Chrome can drop a pointer capture halfway.)
    const listening = new AbortController();
    const on = { capture: true, signal: listening.signal };
    lift.current = () => {
      lift.current = null;
      listening.abort();
      board.up();
      hand.up();
    };
    const mine = (fn: (e: globalThis.PointerEvent) => void) => (e: globalThis.PointerEvent) => e.pointerId === down.pointerId && fn(e);
    window.addEventListener("pointermove", mine((e) => {
      // A fast hand makes more points than there are frames.
      const all = e.getCoalescedEvents?.() ?? [];
      for (const point of all.length ? all : [e]) board.move(pagePoint(point));
      hand.move({ x: e.clientX, y: e.clientY }, e.pressure || 0.5);
    }), on);
    for (const end of ["pointerup", "pointercancel"] as const) window.addEventListener(end, mine(() => lift.current?.()), on);
    // Capturing, so buttons that lose the focus are heard here too.
    window.addEventListener("blur", (e) => e.target === window && lift.current?.(), on);
  };

  const { squares, w, h } = board.sheet;
  return (
    <>
      <div ref={ref} className="pc-board" data-low={board.sheet.low} role="group" aria-label={text.label} style={{ width: w, height: h, background: colors.sticky }}
        // The page still scrolls and zooms under it.
        onWheel={(e) => editor.getContainer().dispatchEvent(new WheelEvent("wheel", e.nativeEvent))}
      >
        <div className="pc-squares" style={{ width: squares, height: squares }} onPointerDown={onDown} onPointerMove={(e) => place(e)} onPointerLeave={(e) => place(e, false)}>
          {board.cells.map((letter, i) => (
            <button
              key={i}
              type="button"
              aria-label={text.square(Math.floor(i / 3) + 1, (i % 3) + 1, letter)}
              aria-disabled={!board.open || letter !== null}
              // A pointer draws. Only the keyboard and screen readers press.
              onClick={(e) => e.detail === 0 && board.pick(i)}
            />
          ))}
        </div>
        <p className="pc-foot">
          <button type="button" data-sound="crush" onClick={() => show.stopGame()}>{text.stop}</button>
        </p>
        <span role="status" className="sr-only">{board.news}</span>
      </div>
      <div ref={pen} className="pc-pen" data-shown="false" aria-hidden="true">
        <CursorArrow color={colors.you} tool="pencil" />
        <CursorTag color={colors.you} name={presence.you} />
      </div>
    </>
  );
}
