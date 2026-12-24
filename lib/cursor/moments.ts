/** Small things between the scenes, and the rare ones. Which one comes is chance, but none twice until all were seen. */
import type { Vec } from "@/lib/canvas";
import { lines, presence } from "@/lib/cursorContent";
import { colors } from "@/lib/colors";
import type { Director } from "./director";
import { circle } from "./motion";
import type { Act } from "./types";

const say = lines.moments;

type Small = Omit<Act, "kind"> & { kind?: Act["kind"] };

/** Try another text, think, and put the old one back. */
async function tryText(d: Director, name: string, text: string, comment?: string) {
  const before = d.textOf(name);
  await d.openText(name);
  await d.type(name, text);
  d.closeText();
  await d.to(name, { fx: 0.6, fy: 1.6 });
  await d.think(1500);
  if (comment) await d.say(comment);
  d.hush();
  await d.openText(name);
  await d.type(name, before);
  d.closeText();
}

const under = (d: Director, name: string, width: number): Vec[] => {
  const { x, y, h } = d.box(name);
  return [{ x, y: y + h + 1 }, { x: x + width / 2, y: y + h + 4 }, { x: x + width, y: y + h }];
};

const small: Small[] = [
  {
    id: "moment-typo", title: "A typo in a heading", brief: "Misspell this heading, notice it a little late, fix it.",
    pages: ["home"], anchor: "blog-heading",
    async perform(d) {
      await d.openText("blog-heading", "text", true);
      await d.type("blog-heading", say.blogTypo.wrong);
      d.closeText();
      await d.to("blog-heading", { fx: 0.8, fy: 1.4 });
      await d.think(2000);
      await d.say(say.blogTypo.say);
      d.hush();
      await d.openText("blog-heading");
      await d.type("blog-heading", say.blogTypo.right);
      d.closeText();
    },
  },
  {
    id: "moment-honest", title: "A more honest heading", brief: "Rename this heading to something more honest, then put it back.",
    pages: ["home"], anchor: "selected-work-heading",
    perform: (d) => tryText(d, "selected-work-heading", say.honest.text),
  },
  {
    id: "moment-star", title: "Draws attention to the button", brief: "Draw something around the button to make people press it.",
    pages: ["home"], anchor: "hero-cta",
    async perform(d) {
      const { x, y, w, h } = d.box("hero-cta");
      const lines3 = [-0.5, 0, 0.5].map((a) => [{ x: x + w + 10, y: y + h / 2 + a * 24 }, { x: x + w + 28, y: y + h / 2 + a * 46 }]);
      const marks = await d.draw(lines3, { color: colors.prerita, width: 2.2 });
      await d.say(say.star);
      d.hush();
      await d.think(1500);
      await d.erase(marks);
    },
  },
  {
    id: "moment-straight", title: "Straightens a card", brief: "Turn or move this card until it looks straight to you.",
    pages: ["home", "work"], anchor: ["work-fitpass-partner-app", "work-abhiloans-onboarding"],
    async perform(d) {
      const card = d.has("work-fitpass-partner-app") ? "work-fitpass-partner-app" : "work-abhiloans-onboarding";
      await d.to(card, { fx: 0.97, fy: 0.1 });
      await d.think(900);
      await d.say(say.straight);
      d.hush();
      await d.click();
      for (const degrees of [0.4, 0.9, 1.5, 1, 0.3, -0.3, 0]) {
        d.change(card, { rot: (degrees * Math.PI) / 180 });
        await d.pause(110, 300);
      }
      await d.think(1200);
    },
  },
  {
    id: "moment-size", title: "Smaller, bigger, the same", brief: "Make this heading smaller, then bigger, then the size it was.",
    pages: ["home"], anchor: ["outside-work-heading", "blog-heading"],
    async perform(d) {
      const heading = d.sees("outside-work-heading") ? "outside-work-heading" : "blog-heading";
      const size = Number(d.shape(heading).props.fontSize);
      await d.to(heading, { fx: 0.5, fy: 0.7 });
      await d.click();
      await d.say(say.smaller, 300);
      for (let s = size - 1; s >= size - 5; s--) { d.change(heading, { props: { fontSize: s } }); await d.pause(80, 150); }
      await d.think(900);
      await d.say(say.bigger, 300);
      for (let s = size - 4; s <= size + 6; s++) { d.change(heading, { props: { fontSize: s } }); await d.pause(80, 150); }
      await d.think(1100);
      for (let s = size + 5; s >= size; s--) { d.change(heading, { props: { fontSize: s } }); await d.pause(80, 150); }
      await d.say(say.same);
      d.hush();
    },
  },
  {
    id: "moment-purple", title: "A colour she regrets", brief: "Try a colour next to this heading, regret it, remove it.",
    pages: ["home"], anchor: ["selected-work-heading", "teams-heading"],
    async perform(d) {
      const heading = d.sees("selected-work-heading") ? "selected-work-heading" : "teams-heading";
      const { x, y } = d.box(heading);
      const scribble = Array.from({ length: 12 }, (_, i) => ({ x: x + 250 + i * 8, y: y + (i % 2 ? 26 : 4) }));
      const marks = await d.draw([scribble], { color: colors.stakeholder, width: 7, pace: 0.8 });
      await d.say(say.purple);
      await d.think(1300);
      await d.say(say.noPurple, 500);
      d.hush();
      await d.erase(marks);
    },
  },
  {
    id: "moment-coffee", title: "Puts a cup down on the page", brief: "Leave the ring of a cup on the page.",
    pages: ["home", "about"], anchor: ["hero-cta", "about-title"],
    async perform(d) {
      const { x, y } = d.box(d.has("hero-cta") ? "hero-cta" : "about-title");
      const spot = d.has("hero-cta") ? { x: x + 250, y: y + 24 } : { x: x + 400, y: y + 20 };
      const marks = await d.draw([circle(spot.x, spot.y, 24, 23)], { color: colors.coffee, width: 3.4, pace: 1.1 });
      await d.say(say.coffee);
      d.hush();
      await d.think(2200);
      await d.erase(marks);
    },
  },
  {
    id: "moment-doodle", title: "Doodles while thinking", brief: "Doodle whatever your hand does when you think. Erase it or leave it.",
    pages: ["home"], anchor: ["teams-heading", "footer-closing", "hero-cta"],
    async perform(d) {
      const name = ["teams-heading", "footer-closing", "hero-cta"].find((n) => d.has(n) && d.sees(n)) ?? "hero-cta";
      const { x, y } = d.box(name);
      const c = { x: x + 390, y: y + 18 };
      const petals = Array.from({ length: 5 }, (_, i) => circle(c.x + Math.cos(i * 1.257) * 11, c.y + Math.sin(i * 1.257) * 11, 6));
      await d.draw([circle(c.x, c.y, 5), ...petals, [{ x: c.x, y: c.y + 17 }, { x: c.x + 3, y: c.y + 32 }, { x: c.x, y: c.y + 46 }]]);
      await d.think(2600);
    },
  },
  {
    id: "moment-illustration", title: "Moves the drawing a little", brief: "Move the drawing at the top around until you are happy.",
    pages: ["home"], anchor: "hero-illustration",
    async perform(d) {
      await d.drag("hero-illustration", 12, 9, { fx: 0.5, fy: 0.5 });
      await d.think(1200);
      await d.drag("hero-illustration", -5, -14, { fx: 0.5, fy: 0.5 });
      await d.think(1400);
      await d.undo();
    },
  },
  {
    id: "moment-underline", title: "Underlines a heading", brief: "Underline this heading by hand, then decide if it needs it.",
    pages: ["home"], anchor: ["outside-work-heading", "teams-heading"],
    async perform(d) {
      const heading = d.sees("outside-work-heading") ? "outside-work-heading" : "teams-heading";
      const { x, y } = d.box(heading);
      const marks = await d.draw([[{ x, y: y + 28 }, { x: x + 70, y: y + 31 }, { x: x + 140, y: y + 27 }], [{ x: x + 8, y: y + 33 }, { x: x + 130, y: y + 32 }]]);
      await d.think(1800);
      await d.erase(marks);
    },
  },
  {
    id: "moment-so-far", title: "Work (so far)", brief: "Add to this title so that it is more accurate.",
    pages: ["work"], anchor: "work-heading",
    perform: (d) => tryText(d, "work-heading", say.soFar.text, say.soFar.say),
  },
  {
    id: "moment-counting", title: "Counts the cards", brief: "Point at the cards one by one, as if counting them.",
    pages: ["work"], anchor: "work-subtitle",
    async perform(d) {
      const cards = d.editor.getCurrentPageShapes().filter((s) => s.type === "project-card").sort((a, b) => a.y - b.y).slice(0, 3);
      for (const [i, card] of cards.entries()) {
        await d.to(String(card.meta?.variationId), { fx: 0.12, fy: 0.35 });
        await d.say(say.counting[i], 250);
      }
      await d.say(say.counting[3]);
      d.hush();
    },
  },
  {
    id: "moment-gap", title: "Measures a gap", brief: "Measure the space between two things on the page.",
    pages: ["work", "contact"], anchor: ["work-subtitle", "contact-subtitle"],
    async perform(d) {
      const { x, y, w } = d.box(d.has("work-subtitle") ? "work-subtitle" : "contact-subtitle");
      const right = x + Math.min(w, 420);
      const marks = await d.draw(
        [[{ x: right, y: y - 26 }, { x: right, y: y - 2 }], [{ x: right - 6, y: y - 26 }, { x: right + 6, y: y - 26 }], [{ x: right - 6, y: y - 2 }, { x: right + 6, y: y - 2 }]],
        { color: colors.prerita, width: 1.2 }
      );
      await d.say(say.gap);
      d.hush();
      await d.erase(marks);
    },
  },
  {
    id: "moment-still-true", title: "Rereads her own story", brief: "Read this paragraph with your cursor, underline something that is still true.",
    pages: ["about"], anchor: ["about-p2", "about-p1"],
    async perform(d) {
      const name = d.sees("about-p2") ? "about-p2" : "about-p1";
      for (const [fx, fy] of [[0.05, 0.15], [0.5, 0.18], [0.9, 0.2], [0.1, 0.45], [0.6, 0.5]]) await d.to(name, { fx, fy });
      const marks = await d.draw([under(d, name, 190)], { color: colors.prerita });
      await d.say(say.still);
      d.hush();
      await d.think(1500);
      await d.erase(marks);
    },
  },
  {
    id: "moment-hello", title: "Too formal", brief: "Try another way to say hi in this title, then put it back.",
    pages: ["about"], anchor: "about-title",
    perform: (d) => tryText(d, "about-title", say.hello.text, say.hello.say),
  },
  {
    id: "moment-say-hi", title: "Say hi", brief: "Try a friendlier title here, then put it back.",
    pages: ["contact"], anchor: "contact-title",
    perform: (d) => tryText(d, "contact-title", say.sayHi.text, say.sayHi.say),
  },
  {
    id: "moment-arrow", title: "Points at the email address", brief: "Draw an arrow to your email address.",
    pages: ["contact"], anchor: "contact-email",
    async perform(d) {
      const { x, y, h } = d.box("contact-email");
      const tip = { x: x + 262, y: y + h / 2 };
      await d.draw([[{ x: tip.x + 84, y: tip.y - 24 }, { x: tip.x + 44, y: tip.y - 18 }, tip], [{ x: tip.x + 13, y: tip.y - 9 }, tip, { x: tip.x + 13, y: tip.y + 7 }]], { color: colors.prerita });
      await d.say(say.arrow);
      d.hush();
      await d.think(2500);
    },
  },
  {
    id: "moment-who-wrote", title: "Winces at her own words", brief: "Read this line like you see it for the first time.",
    pages: ["case"], anchor: "case:tagline",
    async perform(d) {
      for (const fx of [0.05, 0.35, 0.7]) await d.to("case:tagline", { fx, fy: 0.6 });
      await d.think(1400);
      await d.say(say.whoWrote);
      await d.think(900);
      await d.say(say.iWrote);
      d.hush();
    },
  },
  {
    id: "moment-guide", title: "Lines things up", brief: "Draw a line along the left side and check that everything is on it.",
    pages: ["case"], anchor: "case:title",
    async perform(d) {
      const { x, y } = d.box("case:title");
      const marks = await d.draw([[{ x: x - 5, y: y - 24 }, { x: x - 5, y: y + 190 }]], { color: colors.prerita, width: 1 });
      await d.think(900);
      d.nudge("case:title", -d.pixel);
      await d.pause(400, 700);
      d.nudge("case:title", d.pixel);
      await d.say(say.guide);
      d.hush();
      await d.erase(marks);
    },
  },
  {
    id: "moment-scratch", title: "Starts a drawing, gives up", brief: "Start drawing something on this page and give up on it.",
    pages: ["case", "contact"], anchor: ["case:title", "contact-title"],
    async perform(d) {
      const { x, y } = d.box(d.has("case:title") ? "case:title" : "contact-title");
      const marks = await d.draw([
        [{ x: x + 400, y: y - 10 }, { x: x + 450, y: y - 14 }, { x: x + 452, y: y + 22 }, { x: x + 402, y: y + 20 }, { x: x + 400, y: y - 9 }],
        [{ x: x + 412, y: y + 2 }, { x: x + 425, y: y + 9 }],
      ]);
      await d.think(1500);
      await d.say(say.scratch, 400);
      d.hush();
      await d.erase(marks);
    },
  },
  {
    id: "moment-moved", title: "Remembers that the visitor moved something", brief: "Someone moved a thing on an earlier visit. You left it like that.",
    pages: "any", anchor: ["hero-title", "work-heading", "about-title", "contact-title", "case:title"],
    when: ({ memory }) => memory.movedVisit === memory.visits - 1 && memory.visits > 1,
    async perform(d) {
      await d.think(900);
      await d.say(say.moved);
      d.hush();
    },
  },
  {
    id: "moment-late", title: "Up late", brief: "It is the middle of the night. Move slowly.",
    pages: "any", anchor: ["hero-title", "work-heading", "about-title", "contact-title", "case:title"],
    when: ({ hour }) => hour >= 23 || hour < 5,
    async perform(d) {
      await d.think(1800);
      await d.say(say.late);
      d.hush();
      await d.think(4000);
    },
  },
  {
    id: "moment-monday", title: "Monday, tidying", brief: "Tidy up: small moves, everything back in its place.",
    pages: "any", anchor: ["hero-title", "work-heading", "about-title", "contact-title", "case:title"],
    when: ({ day }) => day === 1,
    async perform(d) {
      const name = ["hero-title", "work-heading", "about-title", "contact-title", "case:title"].find((n) => d.has(n))!;
      await d.say(say.monday);
      d.hush();
      await d.drag(name, 5, -4);
      await d.think(800);
      await d.undo();
      await d.think(800);
    },
  },
  {
    id: "rare-asleep", kind: "rare", title: "Falls asleep", brief: "Stop moving for a while, then wake up with a start.",
    pages: "any", anchor: ["hero-title", "work-heading", "about-title", "contact-title", "case:title"],
    async perform(d) {
      const { x, y } = d.stage.cursor;
      await d.moveTo({ x, y: y + 60 });
      await d.think(3000);
      d.stage.set({ asleep: true });
      await d.say(say.zzz, 9000);
      d.stage.set({ asleep: false });
      d.hush();
      await d.moveTo({ x: x + 90, y: y - 30 });
      await d.say(say.awake);
      d.hush();
    },
  },
  {
    id: "rare-plane", kind: "rare", title: "A paper plane", brief: "Draw a paper plane and let it go.",
    pages: ["home", "about", "contact"], anchor: ["hero-cta", "about-title", "contact-title"],
    async perform(d) {
      const name = ["hero-cta", "about-title", "contact-title"].find((n) => d.has(n))!;
      const box = d.box(name);
      const at = { x: box.x + 230, y: box.y + 14 };
      const marks = await d.draw([
        [{ x: at.x, y: at.y }, { x: at.x + 46, y: at.y - 18 }],
        [{ x: at.x + 46, y: at.y - 18 }, { x: at.x + 20, y: at.y + 18 }],
        [{ x: at.x + 20, y: at.y + 18 }, { x: at.x + 14, y: at.y + 5 }, { x: at.x, y: at.y }],
        [{ x: at.x + 14, y: at.y + 5 }, { x: at.x + 46, y: at.y - 18 }],
      ]);
      await d.pause(400, 800);
      const ids = new Set(marks.map((m) => m.id));
      for (let t = 0, dx = 0; t < 3200; ) {
        const passed = await d.frame();
        t += passed;
        const step = passed * (0.05 + t / 6000);
        dx += step;
        const lift = -step * 0.42 + Math.sin(dx / 34) * 0.8;
        d.stage.marks = d.stage.marks.map((m) => (ids.has(m.id) ? { ...m, points: m.points.map((p) => ({ x: p.x + step, y: p.y + lift })) } : m));
        d.stage.set();
      }
      d.stage.marks = d.stage.marks.filter((m) => !ids.has(m.id));
      await d.say(say.plane);
      d.hush();
    },
  },
  {
    id: "rare-stakeholder", kind: "rare", title: "A stakeholder walks in", brief: "Someone else's cursor comes in and asks to make it pop. Send them away.",
    pages: ["home", "work"], anchor: ["hero-title", "work-heading"],
    async perform(d) {
      const { x, y } = d.box(d.has("hero-title") ? "hero-title" : "work-heading");
      const guest = { name: presence.guest, color: colors.stakeholder, x: x - 260, y: y + 150, text: "" };
      const slide = async (to: Vec, ms: number) => {
        const from = { x: guest.x, y: guest.y };
        for (let t = 0; t < ms; ) {
          t = Math.min(ms, t + (await d.frame()));
          const s = (1 - Math.cos((t / ms) * Math.PI)) / 2;
          guest.x = from.x + (to.x - from.x) * s;
          guest.y = from.y + (to.y - from.y) * s;
          d.stage.set({ guest: { ...guest } });
        }
      };
      await slide({ x: x + 120, y: y + 70 }, 1900);
      for (let i = 1; i <= say.pop.length; i++) {
        guest.text = say.pop.slice(0, i);
        d.stage.set({ guest: { ...guest } });
        await d.pause(35, 80);
      }
      await d.pause(900, 1300);
      await d.moveTo({ x: x + 165, y: y + 82 });
      await d.say(say.popReply);
      d.hush();
      guest.text = "";
      await slide({ x: x - 300, y: y + 120 }, 1500);
      d.stage.set({ guest: null });
      await d.think(1200);
    },
  },
];

export const moments: Act[] = small.map((act) => ({ kind: "moment", ...act }));
