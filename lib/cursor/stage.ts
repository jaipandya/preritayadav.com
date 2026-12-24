/**
 * Everything of hers that is on screen: the cursor, what she says, what she draws, and the changes she shows on
 * shapes. Drawn by components/cursor/CursorLayer.tsx. The visitor's canvas itself is never changed from here.
 */
import type { Box, Editor, ShapeId, ShapePreview, Vec } from "@/lib/canvas";
import type { Board } from "./board";
import type { Guest, Mark, Note } from "./types";

/** The canvas is zoomed out to fit a phone: what she writes is made larger, and single pixels do not show. */
export const isSmall = (editor: Editor) => editor.getZoomLevel() < 0.75;

export type Choice = { id: string; label: string; href?: string };
export type Focus = { id: ShapeId; value: string; all: boolean };

export class Stage {
  /** Page coordinates. */
  cursor: Vec = { x: 0, y: 0 };
  visible = false;
  pressed = false;
  tool: "arrow" | "pencil" | "eraser" = "arrow";
  bubble = "";
  choices: Choice[] = [];
  marks: Mark[] = [];
  notes: Note[] = [];
  /** The shape whose text she is changing. */
  focus: Focus | null = null;
  guest: Guest | null = null;
  /** The sheet for tic tac toe. */
  board: Board | null = null;
  asleep = false;
  following = false;

  private version = 0;
  private nextId = 1;
  private readonly listeners = new Set<() => void>();
  private readonly patched = new Set<ShapeId>();

  constructor(readonly editor: Editor) {}

  subscribe = (fn: () => void) => {
    this.listeners.add(fn);
    return () => void this.listeners.delete(fn);
  };
  getVersion = () => this.version;

  /** Something other than the position of the cursor changed. */
  set(change: Partial<Pick<Stage, "visible" | "pressed" | "tool" | "bubble" | "choices" | "focus" | "guest" | "board" | "asleep" | "following">> = {}) {
    Object.assign(this, change);
    this.version++;
    this.listeners.forEach((fn) => fn());
  }

  /** By `variationId`, looked up every time: Reset gives every shape a new id. */
  find(variationId: string) {
    return this.editor.getCurrentPageShapes().find((s) => s.meta?.variationId === variationId);
  }

  /** Where the shape shows, in page coordinates. */
  boxOf(variationId: string): Box | null {
    const shape = this.find(variationId);
    const util = shape && this.editor.getShapeUtil(shape.type);
    if (!shape || !util) return null;
    const shown = this.editor.present(shape);
    const { w, h } = util.getGeometry(shown).bounds;
    return { x: shown.x, y: shown.y, w, h };
  }

  toScreen({ x, y }: Vec): Vec {
    const camera = this.editor.getCamera();
    return { x: (x + camera.x) * camera.z, y: (y + camera.y) * camera.z };
  }

  /** Whether the visitor can see this point of the page, with some room around it. */
  inView(point: Vec, room = 24): boolean {
    const { width, height } = this.editor.getViewportScreenBounds();
    const p = this.toScreen(point);
    return p.x >= room && p.x <= width - room && p.y >= room && p.y <= height - room;
  }

  patch(id: ShapeId, patch: ShapePreview | null) {
    this.editor.setPreview(id, patch);
    if (patch) this.patched.add(id);
    else this.patched.delete(id);
  }

  addMark(mark: Omit<Mark, "id">): Mark {
    const added = { ...mark, id: this.nextId++ };
    this.marks = [...this.marks, added];
    this.set();
    return added;
  }

  extend(mark: Mark, point: Vec) {
    this.marks = this.marks.map((m) => (m.id === mark.id ? { ...m, points: [...m.points, point] } : m));
    this.set();
  }

  removeMark(id: number) {
    this.marks = this.marks.filter((m) => m.id !== id);
    this.set();
  }

  putNote(note: Omit<Note, "id"> & { id?: number }): Note {
    const put = { ...note, id: note.id ?? this.nextId++ };
    this.notes = [...this.notes.filter((n) => n.id !== put.id), put];
    this.set();
    return put;
  }

  /** The end of an act, or of an act that was cut short: every shape is the visitor's again. */
  clear() {
    for (const id of this.patched) this.editor.setPreview(id, null);
    this.patched.clear();
    this.marks = [];
    this.notes = [];
    this.set({ bubble: "", choices: [], focus: null, guest: null, board: null, tool: "arrow", pressed: false, asleep: false });
  }
}
