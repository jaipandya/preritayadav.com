import { useEffect, useRef, type CSSProperties, type PointerEvent } from "react";
import { colors } from "@/lib/colors";
import { lines, presence } from "@/lib/cursorContent";
import type { Board } from "@/lib/cursor/board";
import { lineAt } from "@/lib/cursor/dotsAndBoxes";
import type { Show } from "@/lib/cursor/show";
import type { Stage } from "@/lib/cursor/stage";
import { hand } from "@/lib/foley";
import { CursorArrow, CursorTag } from "./CursorArrow";
import { useFrame } from "./useFrame";

const { game: text, dots } = lines;

/** A place on the sheet for the keyboard and screen readers. A pointer draws, so only they press. */
function Place({ board, index, label, taken, style }: { board: Board; index: number; label: string; taken: boolean; style?: CSSProperties }) {
  return <button type="button" style={style} aria-label={label} aria-disabled={!board.open || taken} onClick={(e) => e.detail === 0 && board.pick(index)} />;
}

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
 * The sheet for a game (lib/cursor/board.ts). Over the squares the visitor has a pencil. Everywhere else the page
 * works as always. The squares or lines are buttons too, for the keyboard and screen readers.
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
      <div ref={ref} className="pc-board" data-low={board.sheet.low} role="group" aria-label={board.game === "dots" ? dots.label : text.label} style={{ width: w, height: h, background: colors.sticky }}
        // The page still scrolls and zooms under it.
        onWheel={(e) => editor.getContainer().dispatchEvent(new WheelEvent("wheel", e.nativeEvent))}
      >
        <div className="pc-squares" data-game={board.game} style={{ width: squares, height: squares }} onPointerDown={onDown} onPointerMove={(e) => place(e)} onPointerLeave={(e) => place(e, false)}>
          {board.game === "letters" &&
            board.cells.map((letter, i) => <Place key={i} board={board} index={i} label={text.square(Math.floor(i / 3) + 1, (i % 3) + 1, letter)} taken={letter !== null} />)}
          {board.game === "dots" &&
            board.lines.map((who, i) => {
              const { across, from } = lineAt(i);
              const third = squares / 3;
              // Lying over its line.
              const style = { left: from.x * third + (across ? 8 : -8), top: from.y * third + (across ? -8 : 8), width: across ? third - 16 : 16, height: across ? 16 : third - 16 };
              return <Place key={i} board={board} index={i} label={dots.line(across, from.y + 1, from.x + 1, who)} taken={who !== null} style={style} />;
            })}
        </div>
        <p className="pc-foot">
          <span>{board.score}</span>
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
