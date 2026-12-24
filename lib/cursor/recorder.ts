/**
 * Records Prerita working on the canvas with the normal tools: her mouse, the shapes she changes, what she draws, writes
 * and says. Used by the rehearsal panel, in development only.
 */
import type { AnyShape, Editor, ShapePreview, Vec } from "@/lib/canvas";
import type { Take, TakeStep } from "./types";

type DistributiveOmitTime<T> = T extends [number, ...infer Rest] ? Rest : never;
const round = (n: number) => Math.round(n * 10) / 10;

/** How a shape differs from how it was, as a preview. Null when it does not. */
export function difference(before: AnyShape, after: AnyShape | undefined): ShapePreview | null {
  if (!after) return { hidden: true };
  if (before === after) return null;
  const props = Object.fromEntries(Object.entries(after.props).filter(([key, value]) => before.props[key] !== value));
  const patch: ShapePreview = {
    ...(after.x !== before.x ? { dx: round(after.x - before.x) } : {}),
    ...(after.y !== before.y ? { dy: round(after.y - before.y) } : {}),
    ...(after.rot !== before.rot ? { rot: after.rot - before.rot } : {}),
    ...(Object.keys(props).length ? { props } : {}),
  };
  return Object.keys(patch).length ? patch : null;
}

export class Recorder {
  private readonly steps: TakeStep[] = [];
  private readonly start = performance.now();
  private readonly original: AnyShape[];
  private readonly patches = new Map<string, string>();
  /** Strokes and texts on the canvas, by the number they have in the recording. */
  private readonly strokes = new Map<string, number>();
  private readonly texts = new Map<string, { n: number; last: string }>();
  private stroke: number | null = null;
  private count = 0;
  private readonly offs: Array<() => void>;

  constructor(private readonly editor: Editor, private readonly id: string, private readonly anchor: string, private readonly origin: Vec) {
    this.original = editor.getCurrentPageShapes();
    this.offs = [
      editor.on("event", ({ name, point }) => {
        const p = this.place(editor.screenToPage(point));
        this.add(["m", p.x, p.y]);
        if (name === "pointer_down") {
          this.add(["d"]);
          if (editor.getCurrentToolId() === "draw") this.stroke = this.count++;
        }
        if (this.stroke !== null) this.add(["s", this.stroke, p.x, p.y]);
        if (name === "pointer_up") {
          this.add(["u"]);
          this.stroke = null;
        }
      }),
      editor.on("change", () => this.compare()),
    ];
  }

  private place(p: Vec): Vec {
    return { x: round(p.x - this.origin.x), y: round(p.y - this.origin.y) };
  }

  private add(step: DistributiveOmitTime<TakeStep>) {
    this.steps.push([Math.round(performance.now() - this.start), ...step] as TakeStep);
  }

  /** The speech bubble. */
  say(text: string) {
    this.add(["b", text]);
  }

  private compare() {
    const now = new Map(this.editor.getCurrentPageShapes().map((s) => [s.id as string, s]));
    const known = new Set(this.original.map((s) => s.id as string));
    for (const shape of this.original) {
      const name = shape.meta?.variationId;
      if (typeof name !== "string") continue;
      const patch = difference(shape, now.get(shape.id));
      const key = JSON.stringify(patch);
      if (key === (this.patches.get(name) ?? "null")) continue;
      this.patches.set(name, key);
      this.add(["p", name, patch]);
    }
    for (const [id, shape] of now) {
      if (known.has(id)) continue;
      if (shape.type === "draw" && !this.strokes.has(id)) this.strokes.set(id, this.stroke ?? this.count - 1);
      if (shape.type === "text") {
        const text = this.texts.get(id) ?? { n: this.count++, last: "" };
        const { x, y } = this.place(shape);
        const last = `${x} ${y} ${String(shape.props.text)}`;
        if (last !== text.last) this.add(["n", text.n, x, y, String(shape.props.text)]);
        this.texts.set(id, { ...text, last });
      }
    }
    for (const [id, n] of this.strokes) {
      if (now.has(id)) continue;
      this.strokes.delete(id);
      this.add(["e", n]);
    }
  }

  /** Ends the recording and puts the canvas back as it was before. */
  finish(): Take {
    this.offs.forEach((off) => off());
    const { editor } = this;
    editor.setEditingShape(null);
    editor.run(() => {
      const before = new Set<string>(this.original.map((s) => s.id));
      editor.deleteShapes(editor.getCurrentPageShapes().filter((s) => !before.has(s.id)).map((s) => s.id));
      for (const shape of this.original) editor.store.put(shape as never);
    });
    editor.clearHistory();
    editor.setCurrentTool("browse");
    return { version: 1, id: this.id, anchor: this.anchor, steps: this.steps };
  }
}
