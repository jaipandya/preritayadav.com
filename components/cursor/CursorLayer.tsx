import { Component, lazy, Suspense, useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import "./cursor.css";
import type { Editor } from "@/lib/canvas";
import { colors } from "@/lib/colors";
import { usePathname } from "@/lib/navigation";
import { presence } from "@/lib/cursorContent";
import { Show } from "@/lib/cursor/show";
import { placeTag } from "@/lib/cursor/place";
import { isSmall, type Stage } from "@/lib/cursor/stage";
import { pageKind, type Mark } from "@/lib/cursor/types";
import { CursorArrow, CursorTag } from "./CursorArrow";
import { GameBoard } from "./GameBoard";
import { Presence } from "./Presence";
import { useFrame } from "./useFrame";
import { YouTag } from "./YouTag";

/** Rehearsing and recording is for Prerita, on her own computer: `/?rehearse` with `bun dev`. Not in the built site. */
const RehearsalPanel = import.meta.env.DEV ? lazy(() => import("./RehearsalPanel")) : null;

/** If anything about her cursor breaks, it disappears and the canvas goes on. */
class Quietly extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

/**
 * Prerita's cursor at work on the canvas, like a second person in a design file (lib/cursor, docs/prerita-cursor.md).
 * It lies over the canvas and lets every click through, except on its own buttons.
 */
export function CursorLayer({ editor }: { editor: Editor }) {
  const path = usePathname();
  if (!pageKind(path)) return null;
  return <Quietly key={path}><Visit editor={editor} path={path} /></Quietly>;
}

function Visit({ editor, path }: { editor: Editor; path: string }) {
  const [show, setShow] = useState<Show | null>(null);
  useEffect(() => {
    const next = new Show(editor, path);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setShow(next);
    return () => {
      next.dispose();
      setShow(null);
    };
  }, [editor, path]);
  return show && <Layer show={show} />;
}

function Layer({ show }: { show: Show }) {
  const { stage } = show.director;
  useSyncExternalStore(stage.subscribe, stage.getVersion, stage.getVersion);
  const rehearsing = RehearsalPanel && new URLSearchParams(location.search).has("rehearse");

  return (
    <div className="pc-layer" data-cursor-ui="">
      {stage.board && <GameBoard show={show} board={stage.board} />}
      {(stage.visible || stage.marks.length > 0 || stage.notes.length > 0) && <OnPage stage={stage} />}
      {stage.visible && <Hers show={show} />}
      {stage.guest && <GuestCursor stage={stage} />}
      {stage.visible && <YouTag editor={show.editor} />}
      {show.offered && <Presence show={show} />}
      {rehearsing && RehearsalPanel && (
        <Suspense>
          <RehearsalPanel show={show} />
        </Suspense>
      )}
    </div>
  );
}

/** What she draws and writes: part of the page, so it moves with the camera. */
function OnPage({ stage }: { stage: Stage }) {
  const ref = useFrame<HTMLDivElement>((element) => {
    const { x, y, z } = stage.editor.getCamera();
    element.style.transform = `scale(${z}) translate(${x}px, ${y}px)`;
    element.dataset.small = String(isSmall(stage.editor));
  });
  return (
    <div ref={ref} className="pc-page" aria-hidden="true">
      <svg className="pc-marks">
        {stage.marks.map((mark) => (
          <path key={mark.id} d={pathOf(mark)} fill="none" stroke={mark.color} strokeWidth={mark.width} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={mark.dashed ? "2 7" : undefined} />
        ))}
      </svg>
      {stage.notes.map((note) => (
        <div key={note.id} className={note.sticky ? "pc-sticky" : "pc-written"} style={{ left: note.x, top: note.y, background: note.sticky ? colors.sticky : undefined }}>
          {note.text}
        </div>
      ))}
      <TextFocus stage={stage} />
    </div>
  );
}

const pathOf = ({ points }: Mark) =>
  points.length === 1
    ? `M ${points[0].x} ${points[0].y} h 0.1`
    : points.map((p, i) => `${i ? "L" : "M"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" ");

/** The frame around the shape whose text she edits, with the caret or the selected text in it. */
function TextFocus({ stage }: { stage: Stage }) {
  const { focus, editor } = stage;
  const ref = useFrame<HTMLDivElement>((element) => {
    const shape = focus && editor.getShape(focus.id);
    const util = shape && editor.getShapeUtil(shape.type);
    element.style.display = shape && util ? "" : "none";
    if (!shape || !util || !focus) return;
    const shown = editor.present(shape);
    const { w, h } = util.getGeometry(shown).bounds;
    Object.assign(element.style, { left: `${shown.x - 4}px`, top: `${shown.y - 4}px`, width: `${w + 8}px`, height: `${h + 8}px` });
    const text = element.firstElementChild as HTMLElement;
    const rect = textRect(editor, focus.id, focus.value, focus.all);
    text.style.display = rect ? "" : "none";
    if (rect) Object.assign(text.style, { left: `${rect.x - shown.x + 3}px`, top: `${rect.y - shown.y + 3}px`, width: focus.all ? `${rect.w}px` : "", height: `${rect.h}px` });
  });
  if (!focus) return null;
  return (
    <div ref={ref} className="pc-focus" style={{ borderColor: colors.prerita }}>
      <div className={focus.all ? "pc-selected" : "pc-caret"} style={{ background: colors.prerita }} />
    </div>
  );
}

/** Where a text is on the page: all of it, or the end of it, where the caret is. */
function textRect(editor: Editor, id: string, value: string, all: boolean) {
  const element = editor.getContainer().querySelector(`[data-shape-id="${CSS.escape(id)}"]`);
  if (!element) return null;
  const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
  let node = walker.nextNode();
  while (node && node.textContent !== value) node = walker.nextNode();
  const range = document.createRange();
  if (node) {
    range.setStart(node, all ? 0 : Math.max(0, value.length - 1));
    range.setEnd(node, value.length);
  } else if (value === "") {
    // An empty text has no line of its own yet: the caret goes to the start of the shape.
    const r = element.getBoundingClientRect();
    const start = editor.screenToPage({ x: r.x, y: r.y });
    return { x: start.x, y: start.y, w: 0, h: 18 };
  } else return null;
  const rects = range.getClientRects();
  const r = all ? range.getBoundingClientRect() : rects[rects.length - 1];
  if (!r) return null;
  const z = editor.getZoomLevel();
  const start = editor.screenToPage({ x: all ? r.x : r.right, y: r.y });
  return { x: start.x, y: start.y, w: r.width / z, h: r.height / z };
}

/** Her cursor and what she says. Pinned to the edge of the canvas while she works somewhere else on the page. */
function Hers({ show }: { show: Show }) {
  const { stage } = show.director;
  const { editor } = stage;
  const ref = useFrame<HTMLDivElement>((element) => {
    const { width, height } = editor.getViewportScreenBounds();
    if (stage.following) follow(stage, width, height);
    const { x, y } = stage.toScreen(stage.cursor);
    const outside = x < -30 || y < -30 || x > width + 70 || y > height + 30;
    const px = outside ? Math.max(14, Math.min(width - 96, x)) : x;
    // The toolbar covers the bottom of the canvas.
    const py = outside ? Math.max(44, Math.min(height - 90, y)) : y;
    element.style.transform = `translate(${px}px, ${py}px)`;
    element.dataset.outside = outside ? (y < 0 ? "up" : y > height ? "down" : "side") : "";
    // What she says always fits on the canvas, also on a phone.
    const tag = element.querySelector<HTMLElement>(".pc-tag");
    if (!tag) return;
    const { offsetWidth: w, offsetHeight: h } = tag;
    const { left, top } = outside ? { left: 0, top: 0 } : placeTag({ x: px, y: py }, { w, h }, { w: width, h: height }, stage.bubble !== "", stage.board !== null);
    tag.style.left = `${left}px`;
    tag.style.top = `${top}px`;
  });

  return (
    <div ref={ref} className="pc-cursor" data-pressed={stage.pressed} data-asleep={stage.asleep} onClick={(e) => !(e.target as Element).closest(".pc-choices") && show.touchHer()}>
      <CursorArrow color={colors.prerita} tool={stage.tool} />
      <CursorTag color={colors.prerita} name={presence.name} bubble={stage.bubble}>
        {stage.choices.length > 0 && (
          <span className="pc-choices" role="group" aria-label={`${presence.name}: ${stage.bubble}`}>
            {stage.choices.map(({ id, label, href }) =>
              href ? (
                <a key={id} href={href} onClick={() => show.director.choose(id)}>{label}</a>
              ) : (
                <button key={id} type="button" data-sound="tap" onClick={() => show.director.choose(id)}>{label}</button>
              )
            )}
          </span>
        )}
      </CursorTag>
    </div>
  );
}

/** Ease the camera so that she stays in the middle, without zooming. */
function follow(stage: Stage, width: number, height: number) {
  const camera = stage.editor.getCamera();
  const { x, y } = stage.toScreen(stage.cursor);
  const off = (at: number, size: number) => {
    const from = at - size * 0.45;
    const free = size * 0.2;
    return Math.abs(from) < free ? 0 : from - Math.sign(from) * free;
  };
  const dx = off(x, width);
  const dy = off(y, height);
  if (Math.abs(dx) + Math.abs(dy) < 1) return;
  stage.editor.setCamera({ ...camera, x: camera.x - (dx * 0.08) / camera.z, y: camera.y - (dy * 0.08) / camera.z });
}

function GuestCursor({ stage }: { stage: Stage }) {
  const ref = useFrame<HTMLDivElement>((element) => {
    if (!stage.guest) return;
    const { x, y } = stage.toScreen(stage.guest);
    element.style.transform = `translate(${x}px, ${y}px)`;
    const tag = element.querySelector<HTMLElement>(".pc-tag");
    if (!tag || !stage.guest.text) return;
    const { width, height } = stage.editor.getViewportScreenBounds();
    const { left, top } = placeTag({ x, y }, { w: tag.offsetWidth, h: tag.offsetHeight }, { w: width, h: height }, true);
    tag.style.left = `${left}px`;
    tag.style.top = `${top}px`;
  });
  const { guest } = stage;
  return guest && (
    <div ref={ref} className="pc-cursor" aria-hidden="true">
      <CursorArrow color={guest.color} tool="arrow" />
      <CursorTag color={guest.color} name={guest.name} bubble={guest.text} />
    </div>
  );
}
