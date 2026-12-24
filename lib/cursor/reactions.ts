/** Answers to what the visitor does. Three of each, so doing the same thing again does not get the same answer. */
import { lines } from "@/lib/cursorContent";
import { colors } from "@/lib/colors";
import type { Director } from "./director";
import { circle } from "./motion";
import type { Act, Trigger } from "./types";

const TRIGGERS: Array<{ trigger: Trigger; title: string; brief: string }> = [
  { trigger: "moved", title: "The visitor moved something", brief: "Someone just moved a thing at the cross. Come over and react." },
  { trigger: "resized", title: "The visitor resized something", brief: "Someone just made a thing at the cross larger or smaller. React." },
  { trigger: "wrote", title: "The visitor wrote something", brief: "Someone just wrote something of their own at the cross. React." },
  { trigger: "undid", title: "The visitor brought something back", brief: "Someone deleted a thing at the cross and undid it. React." },
  { trigger: "drew", title: "The visitor drew something", brief: "Someone just drew something at the cross. Come over and react." },
  { trigger: "deleted", title: "The visitor deleted something", brief: "Someone just deleted your work at the cross. React." },
  { trigger: "edited", title: "The visitor changed a text", brief: "Someone just rewrote your words at the cross. React." },
  { trigger: "idle", title: "The visitor is not doing anything", brief: "Nobody has moved for a while. Get their attention, gently, at the cross." },
  { trigger: "returned", title: "The visitor came back to the tab", brief: "Someone went to another tab and came back. React at the cross." },
  { trigger: "highfive", title: "High five", brief: "The visitor's cursor touches yours at the cross. High five." },
];

const beside = (d: Director) => ({ x: d.spot.x + 54 + d.random() * 24, y: d.spot.y + 40 + d.random() * 18 });

/** What the hand does while she says it, one way for each of the three. */
const gestures: Array<(d: Director) => Promise<void>> = [
  async () => {},
  async (d) => {
    await d.draw([circle(d.spot.x, d.spot.y, 34, 27)], { color: colors.prerita, pace: 0.8 });
  },
  async (d) => {
    const { x, y } = d.stage.cursor;
    for (const dy of [-7, 6, -5, 0]) await d.moveTo({ x: x + 1, y: y + dy });
  },
];

async function sparks(d: Director) {
  const { x, y } = d.spot;
  const rays = [-2.4, -1.57, -0.75].map((a) => [{ x: x + Math.cos(a) * 14, y: y + Math.sin(a) * 14 }, { x: x + Math.cos(a) * 30, y: y + Math.sin(a) * 30 }]);
  await d.click();
  await d.draw(rays, { color: colors.prerita, width: 2.4, pace: 1.2 });
}

export const reactions: Act[] = TRIGGERS.flatMap(({ trigger, title, brief }) =>
  lines.reactions[trigger].map((text, i): Act => ({
    id: `reaction-${trigger}-${i + 1}`,
    kind: "reaction",
    title: `${title} (${i + 1} of 3)`,
    brief,
    pages: "any",
    anchor: "visitor",
    trigger,
    async perform(d) {
      // First she notices, then she comes over.
      await d.pause(250, 700);
      if (trigger === "highfive") await sparks(d);
      else {
        await d.moveTo(beside(d));
        await gestures[i](d);
      }
      await d.say(text);
      d.hush();
    },
  }))
);
