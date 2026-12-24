/** The main scenes: one a visit, in this order. Each ends with everything as the visitor left it. */
import { headlines, lines } from "@/lib/cursorContent";
import { colors } from "@/lib/colors";
import { contactEmail } from "@/lib/contactContent";
import type { Director } from "./director";
import { circle, longestPause } from "./motion";
import { readMemory, remember } from "./memory";
import type { Act } from "./types";

const HEADLINE = "hero-sub";
const CTA = "hero-cta";

/** Free space on the home page, right of the button under the drawing. */
const freeSpot = (d: Director) => {
  const { x, y } = d.box(CTA);
  return { x: x + 190, y: y - 30 };
};

/** Whether a link gets someone in touch with her. */
export const isContact = (href: string) => href === "/contact" || href.startsWith("mailto:");

async function userTest(d: Director) {
  const { test } = lines;
  await d.say(test.hello);
  const answer = await d.ask(test.ask, [{ id: "yes", label: test.yes }, { id: "no", label: test.no }]);
  if (answer !== "yes") {
    if (answer === "no") await d.say(test.declined);
    return d.hush();
  }
  await d.say(d.touch ? test.taskTouch : test.task, 0);
  const { samples, href, ms } = await d.watch(40_000, { links: true });
  await d.say(href === null ? test.timeout : isContact(href) ? test.right(ms) : test.wrong);
  // Nothing was pressed, so there is nothing to show or to fix.
  if (href === null) return d.hush();

  // Show the visitor their own path, then where they were not sure.
  const step = Math.max(1, Math.floor(samples.length / 60));
  const path = samples.filter((_, i) => i % step === 0);
  if (path.length > (d.touch ? 1 : 3)) {
    await d.say(test.path, 0);
    await d.draw([path], { color: colors.you, dashed: true, pace: 1.6 });
  }
  // The first moments go into reading the question.
  const pause = d.touch ? null : longestPause(samples.filter((s) => s.at > 1_500));
  // Taps do not show where someone hesitated, only how long it took.
  const slow = d.touch && ms > 9_000;
  remember((m) => ({ test: { visit: m.visits, paused: !!pause || slow } }));
  if (pause) {
    await d.draw([circle(pause.point.x, pause.point.y, 30, 24)], { color: colors.prerita });
    await d.say(test.paused(pause.ms));
  } else await d.say(slow ? test.slow(ms) : test.smooth);
  d.hush();

  if (d.has(CTA) && d.sees(CTA)) {
    await d.openText(CTA, "label", true);
    d.change(CTA, { props: { w: 176 } });
    await d.type(CTA, test.fix, "label");
    d.closeText();
    await d.say(test.fixed);
    await d.think(1200);
  }
  d.hush();
}

export const scenes: Act[] = [
  {
    id: "scene-01-headline",
    kind: "scene",
    title: "Stuck on the headline, then borrows the visitor as a test user",
    brief: "Rewrite the line under your name a few times, the way you really would. End with the text as it was. Stop there: the user test after it runs by itself.",
    pages: ["home"],
    anchor: HEADLINE,
    async perform(d) {
      await d.to(HEADLINE, { fx: 0.7, fy: 1.1 });
      await d.think(500);
      await d.openText(HEADLINE);
      await d.type(HEADLINE, headlines.half);
      await d.pause(700, 1300);
      await d.type(HEADLINE, headlines.first);
      d.closeText();
      await d.to(HEADLINE, { fx: 0.9, fy: 1.4 });
      await d.think(1500);
      await d.undo();
      await d.think(300);
    },
    after: userTest,
  },
  {
    id: "scene-02-back",
    kind: "scene",
    title: "Remembers the visitor and shows the fix",
    brief: "Change the label of the first button to something clearer and make it a little wider. Look at it. Stop there: the question comes by itself.",
    pages: ["home"],
    anchor: CTA,
    async perform(d) {
      const { test, visits } = readMemory();
      // Only what really happened: a finished test in an earlier visit.
      const earlier = test && test.visit < visits ? test : null;
      await d.say(earlier?.paused ? lines.back.fixed : earlier ? lines.back.tested : lines.back.plain);
      d.hush();
      await d.openText(CTA, "label", true);
      d.change(CTA, { props: { w: 176 } });
      await d.type(CTA, lines.back.label, "label");
      d.closeText();
      await d.to(CTA, { fx: 1.15, fy: 1.5 });
      await d.think(900);
    },
    async after(d) {
      const answer = await d.ask(lines.back.ask, [{ id: "yes", label: lines.back.yes }, { id: "no", label: lines.back.no }]);
      if (answer === "yes") await d.say(lines.back.onYes);
      if (answer === "no") {
        await d.say(lines.back.onNo);
        d.hush();
        await d.undo();
      }
      d.hush();
    },
  },
  {
    id: "scene-03-cards",
    kind: "scene",
    title: "Rearranges the work cards, hates it, undoes everything",
    brief: "Swap the first two work cards, push them around, dislike all of it, and undo until they are back.",
    pages: ["home"],
    anchor: "selected-work-heading",
    async perform(d) {
      const cards = d.editor.getCurrentPageShapes().filter((s) => s.type === "project-card").sort((a, b) => a.y - b.y);
      const [one, two] = cards.map((s) => String(s.meta?.variationId));
      if (!two) return;
      const gap = d.box(two).y - d.box(one).y;
      await d.to(one, { fx: 0.4, fy: 0.5 });
      await d.think(1200);
      await d.say(lines.cards.start);
      d.hush();
      await d.drag(one, 26, gap * 0.98);
      await d.drag(two, -8, -gap * 0.95);
      await d.pause(300, 600);
      await d.drag(one, -24, 5);
      await d.to(one, { fx: 1.02, fy: 0.2 });
      await d.think(2200);
      await d.say(lines.cards.hate, 500);
      await d.drag(two, 34, 16);
      await d.think(900);
      await d.say(lines.cards.more, 500);
      d.hush();
      await d.undo();
      await d.think(800);
      await d.say(lines.cards.done);
      d.hush();
    },
  },
  {
    id: "scene-04-chai",
    kind: "scene",
    title: "Not there: a note, a half finished drawing, and back with chai",
    brief: "Leave a note that you are getting chai, draw half a cup, pause as long as you like, then finish it.",
    pages: ["home"],
    anchor: CTA,
    async perform(d) {
      const { x, y } = freeSpot(d);
      const cup = [
        [{ x: x + 20, y: y + 20 }, { x: x + 25, y: y + 48 }, { x: x + 36, y: y + 60 }, { x: x + 60, y: y + 60 }, { x: x + 71, y: y + 48 }, { x: x + 76, y: y + 20 }],
        circle(x + 48, y + 20, 28, 6),
      ];
      await d.draw(cup);
      await d.pause(300, 600);
      const note = d.stage.putNote({ x: x + 118, y: y + 4, text: lines.chai.note, sticky: true });
      await d.pause(500, 900);
      await d.exit();
      await d.wait(26_000 + d.random() * 14_000);
      await d.enter();
      await d.say(lines.chai.back);
      d.hush();
      await d.to(CTA, { dx: 330, dy: 6 });
      await d.click();
      d.stage.notes = d.stage.notes.filter((n) => n.id !== note.id);
      d.stage.set();
      await d.draw([
        [{ x: x + 75, y: y + 28 }, { x: x + 92, y: y + 27 }, { x: x + 92, y: y + 46 }, { x: x + 71, y: y + 47 }],
        ...[34, 48, 62].map((s) => [{ x: x + s, y: y + 8 }, { x: x + s + 4, y: y + 1 }, { x: x + s - 3, y: y - 7 }, { x: x + s + 2, y: y - 15 }]),
      ]);
      await d.say(lines.chai.done);
      d.hush();
      await d.think(2500);
    },
  },
  {
    id: "scene-05-vote",
    kind: "scene",
    title: "Torn between two headlines, the visitor chooses",
    brief: "Type two different headlines, going back and forth between them. Stop there: the vote comes by itself.",
    pages: ["home"],
    anchor: HEADLINE,
    async perform(d) {
      await d.openText(HEADLINE, "text", true);
      await d.type(HEADLINE, headlines.voteA.text);
      await d.think(1500);
      await d.type(HEADLINE, headlines.voteB.text);
      d.closeText();
      await d.to(HEADLINE, { fx: 0.95, fy: 1.35 });
      await d.think(1500);
    },
    async after(d) {
      const { voteA, voteB } = headlines;
      const answer = await d.ask(lines.vote.stuck, [voteA, voteB].map(({ id, label }) => ({ id, label })), 30_000);
      const chosen = [voteA, voteB].find(({ id }) => id === answer);
      if (!chosen) {
        await d.say(lines.vote.none);
        return d.hush();
      }
      await d.openText(HEADLINE);
      await d.type(HEADLINE, chosen.text);
      d.closeText();
      // The visitor chose this, so it is a real change: saved, undoable, and part of the next build.
      const id = d.idOf(HEADLINE);
      d.editor.updateShape({ id, props: { text: chosen.text } });
      d.onCommit();
      await d.say(lines.vote.chosen);
      await d.say(lines.vote.build);
      d.hush();
    },
  },
  {
    id: "scene-06-travel",
    kind: "scene",
    title: "Draws a place from her travels",
    brief: "Draw a place you remember in the empty space next to the first button, and say something about it.",
    pages: ["home"],
    anchor: CTA,
    async perform(d) {
      const { x, y } = freeSpot(d);
      const at = (points: number[][]) => points.map(([px, py]) => ({ x: x + px, y: y + py }));
      await d.draw([
        at([[0, 70], [30, 40], [52, 14], [70, 36], [82, 30], [112, 2], [140, 36], [172, 70]]),
        at([[43, 25], [50, 30], [56, 25], [62, 29]]),
        at([[101, 14], [109, 20], [117, 14], [124, 19]]),
      ]);
      await d.say(lines.travel.start);
      d.hush();
      await d.draw([circle(x + 196, y + 14, 11), at([[74, 96], [84, 84], [70, 76], [80, 69]]), at([[104, 96], [100, 84], [84, 76], [87, 69]])]);
      await d.say(lines.travel.more);
      await d.say(lines.travel.end);
      d.hush();
      await d.think(3000);
    },
  },
  {
    id: "scene-07-stakeholder",
    kind: "scene",
    title: "Argues with a sticky note from a stakeholder",
    brief: "Pretend a sticky note asks for a bigger name that pops more. Try it honestly, look at it, undo it, and write back.",
    pages: ["home"],
    anchor: "hero-title",
    async perform(d) {
      const title = "hero-title";
      const { x, y } = freeSpot(d);
      const note = d.stage.putNote({ x: x + 10, y: y - 6, text: lines.stakeholder.sticky, sticky: true });
      await d.think(900);
      await d.moveTo({ x: x + 60, y: y + 50 });
      await d.think(1600);
      await d.say(lines.stakeholder.sigh);
      d.hush();
      await d.openText(title);
      await d.type(title, lines.stakeholder.name);
      d.closeText();
      for (const fontSize of [42, 46, 50, 54]) {
        d.change(title, { props: { fontSize } });
        await d.pause(180, 320);
      }
      await d.to(title, { fx: 0.5, fy: 1.7 });
      await d.think(2400);
      await d.say(lines.stakeholder.result);
      d.hush();
      await d.undo();
      await d.moveTo({ x: x + 40, y: y + 40 });
      await d.click();
      for (let i = 1; i <= lines.stakeholder.reply.length; i++) {
        d.stage.putNote({ ...note, text: `${note.text}\n\n${lines.stakeholder.reply.slice(0, i)}` });
        await d.pause(45, 110);
      }
      await d.think(3500);
    },
  },
  {
    id: "scene-08-pixel",
    kind: "scene",
    title: "Moves one thing by one pixel, repeatedly",
    brief: "Take the title and nudge it by single pixels until it is right. Take it seriously.",
    pages: ["home", "case"],
    anchor: ["hero-title", "case:title"],
    async perform(d) {
      const target = d.has("hero-title") ? "hero-title" : "case:title";
      const { x, y, h } = d.box(target);
      await d.say(lines.pixel.start);
      d.hush();
      const guide = await d.draw([[{ x: x - 4, y: y - 14 }, { x: x - 4, y: y + h + 60 }]], { color: colors.prerita, width: 1 });
      await d.to(target, { fx: 0.3 });
      await d.click();
      for (const [dx, wait] of [[1, 500], [1, 260], [1, 900], [-1, 700]]) {
        d.nudge(target, dx * d.pixel);
        await d.pause(wait);
      }
      await d.think(1300);
      await d.say(lines.pixel.one, 300);
      d.nudge(target, d.pixel);
      await d.think(1500);
      await d.say(lines.pixel.back, 300);
      d.nudge(target, -d.pixel);
      await d.think(900);
      d.nudge(target, -d.pixel);
      d.nudge(target, -d.pixel);
      await d.think(1600);
      await d.erase(guide);
      await d.say(lines.pixel.done);
      await d.think(1200);
      await d.say(lines.pixel.alt);
      d.hush();
    },
  },
  {
    id: "scene-09-your-turn",
    kind: "scene",
    title: "Hands over the pen and watches",
    brief: "Draw a small shaky line, stop, and make room for the visitor. Stop there: the rest comes by itself.",
    pages: ["home"],
    anchor: CTA,
    async perform(d) {
      const { x, y } = freeSpot(d);
      const line = await d.draw([[{ x: x + 10, y: y + 30 }, { x: x + 40, y: y + 12 }, { x: x + 60, y: y + 40 }, { x: x + 90, y: y + 22 }]]);
      await d.think(700);
      await d.erase(line);
    },
    async after(d) {
      const { turn } = lines;
      const answer = await d.ask(turn.ask, [{ id: "yes", label: turn.yes }, { id: "no", label: turn.no }]);
      if (answer !== "yes") {
        if (answer === "no") await d.say(turn.declined);
        return d.hush();
      }
      const drawings = () => d.editor.getCurrentPageShapes().filter((s) => s.type === "draw");
      const before = new Set(drawings().map((s) => s.id));
      d.editor.setCurrentTool("draw");
      // On a phone the pen takes the finger that scrolls: whatever happens, it goes back to browsing.
      const putBack = () => !d.isGone && d.editor.getCurrentToolId() === "draw" && d.editor.setCurrentTool("browse");
      try {
        await d.say(turn.go, 200);
      } catch (e) {
        putBack();
        throw e;
      }
      let lastCount = 0;
      let still = 0;
      let last = performance.now();
      await d.watch(60_000, { done: () => {
        const now = performance.now();
        const count = drawings().length - before.size;
        still = count === lastCount && !d.busy() ? still + Math.min(50, now - last) : 0;
        last = now;
        lastCount = count;
        return count > 0 && still > 3500;
      } }).finally(putBack);
      const own = drawings().filter((s) => !before.has(s.id));
      if (!own.length) {
        await d.say(turn.nothing);
        return d.hush();
      }
      await d.say(turn.liked);
      d.hush();
      // Points of a stroke are x, y, pressure, one after the other.
      const points = own.flatMap((s) => {
        const pts = (s.props.pts as number[] | undefined) ?? [];
        return Array.from({ length: Math.floor(pts.length / 3) }, (_, i) => ({ x: s.x + pts[i * 3], y: s.y + pts[i * 3 + 1] }));
      });
      const xs = points.map((p) => p.x);
      const ys = points.map((p) => p.y);
      const [left, right, top, bottom] = [Math.min(...xs) - 16, Math.max(...xs) + 16, Math.min(...ys) - 16, Math.max(...ys) + 16];
      if (points.length && right - left < 900 && bottom - top < 900) {
        await d.draw(
          [
            [{ x: left, y: top }, { x: right, y: top + 2 }],
            [{ x: right, y: top + 1 }, { x: right - 2, y: bottom }],
            [{ x: right, y: bottom }, { x: left + 1, y: bottom - 2 }],
            [{ x: left, y: bottom }, { x: left, y: top }],
          ],
          { color: colors.prerita, pace: 0.9 }
        );
        await d.say(turn.framed);
      }
      d.hush();
      await d.think(2500);
    },
  },
  {
    id: "scene-10-talk",
    kind: "scene",
    title: "Suggests to just talk",
    brief: "Write a small hello next to the first button, or draw something that says: let's talk.",
    pages: ["home"],
    anchor: CTA,
    async perform(d) {
      const { x, y } = d.box(CTA);
      await d.think(1000);
      await d.draw([
        [{ x: x + 190, y: y - 8 }, { x: x + 165, y: y + 2 }, { x: x + 134, y: y + 14 }],
        [{ x: x + 144, y: y + 4 }, { x: x + 133, y: y + 14 }, { x: x + 147, y: y + 21 }],
      ]);
    },
    async after(d) {
      const { visits } = readMemory();
      await d.say(lines.talk.visits(Math.max(visits, 1)));
      const answer = await d.ask(lines.talk.ask, [
        { id: "mail", label: lines.talk.mail, href: `mailto:${contactEmail}` },
        { id: "later", label: lines.talk.later },
      ], 30_000);
      if (answer === "later") await d.say(lines.talk.onLater);
      d.hush();
    },
  },
];
