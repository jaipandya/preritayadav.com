/**
 * What she does when the visitor changes the page: a table with an answer for everything they can do, to what she is
 * working on (`hers`) and to the rest of the page (`other`). The second chart in docs/prerita-cursor.md is made from it.
 * Short remarks about the rest of the page are in ./reactions.ts.
 */
import { lines } from "@/lib/cursorContent";
import { colors } from "@/lib/colors";
import type { AnyShape } from "@/lib/canvas";
import type { Director } from "./director";
import { circle } from "./motion";
import type { Act } from "./types";

export const DID = ["erased", "erased again", "moved", "resized", "rewrote", "only held", "erased three things", "erased everything", "undid it", "drew", "wrote", "pressed Reset"] as const;
export type Did = (typeof DID)[number];

type Answer = "bringBack" | "rampage" | "agree" | "giveIn" | "remark" | "letGo" | "blank" | "freshStart";

/** "-" cannot happen there: it is one of the other rows. */
export const ANSWERS: Record<Did, { hers: Answer[] | "-"; other: Answer[] | "-" }> = {
  erased: { hers: ["bringBack", "rampage", "agree"], other: ["remark"] },
  // What she brought back. She does not do that twice.
  "erased again": { hers: ["giveIn"], other: ["giveIn"] },
  moved: { hers: ["remark"], other: ["remark"] },
  resized: { hers: ["remark"], other: ["remark"] },
  rewrote: { hers: ["remark"], other: ["remark"] },
  "only held": { hers: ["letGo"], other: "-" },
  "erased three things": { hers: "-", other: ["rampage"] },
  "erased everything": { hers: ["blank"], other: ["blank"] },
  "undid it": { hers: ["remark"], other: ["remark"] },
  drew: { hers: "-", other: ["remark"] },
  wrote: { hers: "-", other: ["remark"] },
  "pressed Reset": { hers: ["freshStart"], other: ["freshStart"] },
};

const NAMES: Record<Answer, string> = {
  bringBack: "Brings it back",
  rampage: "Goes on a rampage: erases more, for show",
  agree: "Agrees, it stays gone",
  giveIn: "Gives in, it stays gone",
  remark: "Says what she thinks of it",
  letGo: "Lets go",
  blank: "Offers to bring it all back",
  freshStart: "Likes a fresh start",
};

/** What can come after an answer, and what is on the canvas then. */
const THEN: Array<[Answer | "kept", string, Answer | "back" | "kept"]> = [
  ["bringBack", "erased again", "giveIn"],
  ["rampage", "Bring it back, or no answer", "back"],
  ["rampage", "Keep it like this", "kept"],
  ["blank", "Bring it back", "back"],
  ["blank", "Leave it empty, or no answer", "kept"],
  ["kept", "Undo or Reset", "back"],
];

/** The chart as a Mermaid drawing, for the docs. */
export function answersChart(): string {
  const out = ["flowchart LR", '  hers(["On what she is working on"])', '  other(["On the rest of the page"])'];
  for (const [id, name] of Object.entries(NAMES)) out.push(`  ${id}["${name}"]`);
  out.push('  back(["The page is whole again"])', '  kept(["It is really gone, and saved"])');
  for (const from of ["hers", "other"] as const) {
    const events = new Map<Answer, Did[]>();
    for (const did of DID) {
      const answers = ANSWERS[did][from];
      if (answers !== "-") for (const answer of answers) events.set(answer, [...(events.get(answer) ?? []), did]);
    }
    for (const [answer, dids] of events) out.push(`  ${from} -->|"${dids.join(", ")}"| ${answer}`);
  }
  for (const [from, event, to] of THEN) out.push(`  ${from} -->|"${event}"| ${to}`);
  return out.join("\n");
}

/** What happened to a shape she had, from how it was and how it is now. */
export function whatChanged(before: AnyShape, now: AnyShape | undefined): Did {
  if (!now) return "erased";
  const text = (s: AnyShape) => [s.props.text, s.props.label, s.props.title].join("\n");
  if (text(before) !== text(now)) return "rewrote";
  if (before.props.w !== now.props.w || before.props.h !== now.props.h) return "resized";
  if (Math.hypot(before.x - now.x, before.y - now.y) > 3 || before.rot !== now.rot) return "moved";
  return "only held";
}

// ─── The answers ─────────────────────────────────────────────

const say = lines.answers;
const oneOf = (d: Director, from: readonly string[]) => from[Math.floor(d.random() * from.length)];

const middleOf = (d: Director, shape: AnyShape) => {
  const bounds = d.editor.getShapeUtil(shape.type)?.getGeometry(shape).bounds;
  return { x: shape.x + Math.min(bounds?.w ?? 60, 260) / 2, y: shape.y + Math.min(bounds?.h ?? 40, 160) / 2 };
};

/** Come over to where it was, or is. */
async function goThere(d: Director) {
  await d.pause(250, 700);
  if (d.lost.length) d.spot = middleOf(d, d.lost[0]);
  await d.moveTo({ x: d.spot.x + 18, y: d.spot.y + 14 });
}

async function talk(d: Director, text: string) {
  await d.say(text);
  d.hush();
}

/** A real change, like the visitor's own undo: saved, and one step to undo. */
function putBack(d: Director) {
  d.editor.putShapes(d.lost);
  d.onCommit();
}

const AT_MOST = 6;

/** The things around her that the visitor can see, each time the nearest one. */
function victims(d: Director): string[] {
  const left = d.editor.getCurrentPageShapes().flatMap((shape) => {
    const name = shape.meta?.variationId;
    return typeof name === "string" && d.editor.isCustomShape(shape) && d.sees(name) ? [{ name, at: middleOf(d, shape) }] : [];
  });
  const order: string[] = [];
  let from = d.spot;
  while (left.length && order.length < AT_MOST) {
    left.sort((a, b) => Math.hypot(a.at.x - from.x, a.at.y - from.y) - Math.hypot(b.at.x - from.x, b.at.y - from.y));
    const next = left.shift()!;
    from = next.at;
    order.push(next.name);
  }
  return order;
}

async function rampage(d: Director) {
  await goThere(d);
  await talk(d, oneOf(d, say.rampage.start));
  const names = victims(d);
  d.stage.set({ tool: "eraser" });
  for (const [i, name] of names.entries()) {
    await d.to(name, { fx: 0.35, fy: 0.5 });
    await d.scrub(name);
    if (i % 2 === 0 && i < names.length - 1) await d.say(say.rampage.during[(i / 2) % say.rampage.during.length], 250);
    else d.hush();
  }
  d.stage.set({ tool: "arrow" });
  await d.think(900);
  await talk(d, say.rampage.done);
}

async function afterRampage(d: Director) {
  const answer = await d.ask(say.rampage.ask, [{ id: "back", label: say.rampage.back }, { id: "keep", label: say.rampage.keep }], 25_000);
  if (answer !== "keep") {
    await d.undo();
    return talk(d, say.rampage.onBack);
  }
  // The visitor wants this, so now it is real: saved, one step to undo, and part of the next build.
  const { editor } = d;
  const ids = editor.getCurrentPageShapes().filter((s) => editor.getPreview(s.id)?.hidden).map((s) => s.id);
  editor.run(() => editor.deleteShapes(ids));
  d.onCommit();
  return talk(d, say.rampage.onKeep);
}

const act = (id: string, title: string, brief: string, perform: Act["perform"], after?: Act["after"]): Act => ({
  id: `reaction-${id}`,
  kind: "reaction",
  title,
  brief,
  pages: "any",
  anchor: "visitor",
  perform,
  after,
});

const remarks = (did: "moved" | "resized" | "rewrote", title: string) =>
  say[did].map((text, i) =>
    act(`mine-${did}-${i + 1}`, `${title} (${i + 1} of 3)`, "Someone changed the thing you were working on, at the cross. React, as a designer.", async (d) => {
      await goThere(d);
      if (i === 1) await d.draw([circle(d.spot.x, d.spot.y, 38, 28)], { color: colors.prerita, pace: 0.8 });
      await talk(d, text);
    })
  );

export const answerActs = {
  bringBack: act(
    "erased-back", "The visitor erased her work: brings it back", "Someone erased what you were working on. Protest. It comes back by itself.",
    async (d) => {
      await goThere(d);
      await talk(d, oneOf(d, say.bringBack.protest));
    },
    async (d) => {
      await d.click();
      putBack(d);
      await d.pause(500, 900);
      await talk(d, oneOf(d, say.bringBack.done));
    }
  ),
  rampage: act("erased-rampage", "The visitor erased her work: she erases more", "Someone erased what you were working on. You love it. Erase more.", rampage, afterRampage),
  agree: act("erased-agree", "The visitor erased her work: she agrees", "Someone erased what you were working on. They are right.", async (d) => {
    await goThere(d);
    await talk(d, oneOf(d, say.agree));
  }),
  giveIn: act("erased-again", "The visitor erased what she brought back", "They erased it again. Give in.", async (d) => {
    await goThere(d);
    await talk(d, say.giveIn);
  }),
  blank: act(
    "erased-everything", "The visitor erased everything", "The page is empty. Take it in.",
    async (d) => {
      await d.think(1_200);
      await talk(d, say.blank.look);
    },
    async (d) => {
      const answer = await d.ask(say.blank.ask, [{ id: "back", label: say.rampage.back }, { id: "keep", label: say.blank.keep }], 30_000);
      if (answer === "back") {
        putBack(d);
        await d.pause(400, 800);
        return talk(d, say.blank.onBack);
      }
      return talk(d, say.blank.onKeep);
    }
  ),
  freshStart: act("reset", "The visitor pressed Reset", "Everything is back to the first version. React.", async (d) => {
    await d.pause(700, 1_200);
    await talk(d, oneOf(d, say.reset));
  }),
  letGo: act("mine-held", "The visitor took hold of her work", "Someone took the thing you were working on. Hands off.", async (d) => {
    await talk(d, oneOf(d, say.letGo));
  }),
};

export const mineRemarks = {
  moved: remarks("moved", "The visitor moved her work"),
  resized: remarks("resized", "The visitor resized her work"),
  rewrote: remarks("rewrote", "The visitor rewrote her work"),
};

export const answers: Act[] = [...Object.values(answerActs), ...Object.values(mineRemarks).flat()];

/** What she can do about something that happened to her own work. */
export function answersTo(did: Did): Act[] {
  if (did === "moved" || did === "resized" || did === "rewrote") return mineRemarks[did];
  const list = ANSWERS[did].hers;
  return list === "-" ? [] : list.flatMap((answer) => (answer === "remark" ? [] : [answerActs[answer]]));
}
