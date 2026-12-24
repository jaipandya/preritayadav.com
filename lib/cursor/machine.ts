/**
 * What Prerita's cursor can be doing, and what may happen next. This table is the state chart: every state has an
 * answer for every event ("-" means the event changes nothing), so TypeScript refuses a forgotten case.
 * The drawing in docs/prerita-cursor.md is made from it (tests/cursorMachine.test.ts checks that it matches).
 */

export const STATES = ["off", "away", "arriving", "resting", "performing", "reacting", "asking", "watching", "leaving"] as const;
export type State = (typeof STATES)[number];

export const EVENTS = [
  "allow",
  "forbid",
  "arrive",
  "arrived",
  "perform",
  "performed",
  "react",
  "reacted",
  "ask",
  "answered",
  "watch",
  "watched",
  "takeover",
  "reset",
  "leave",
  "left",
] as const;
export type Event = (typeof EVENTS)[number];

/** "back" is wherever she was before a reaction. */
type Next = State | "back" | "-";

export const TABLE: Record<State, Record<Event, Next>> = {
  // Sent away by the visitor, less motion asked for, a page she does not visit, or something went wrong.
  off: { allow: "away", forbid: "-", arrive: "-", arrived: "-", perform: "-", performed: "-", react: "-", reacted: "-", ask: "-", answered: "-", watch: "-", watched: "-", takeover: "-", reset: "-", leave: "-", left: "-" },
  // Allowed, but not on the canvas now.
  away: { allow: "-", forbid: "off", arrive: "arriving", arrived: "-", perform: "-", performed: "-", react: "-", reacted: "-", ask: "-", answered: "-", watch: "-", watched: "-", takeover: "-", reset: "-", leave: "-", left: "-" },
  arriving: { allow: "-", forbid: "off", arrive: "-", arrived: "resting", perform: "-", performed: "-", react: "-", reacted: "-", ask: "-", answered: "-", watch: "-", watched: "-", takeover: "-", reset: "-", leave: "leaving", left: "-" },
  // On the canvas, between two things.
  resting: { allow: "-", forbid: "off", arrive: "-", arrived: "-", perform: "performing", performed: "-", react: "reacting", reacted: "-", ask: "-", answered: "-", watch: "-", watched: "-", takeover: "-", reset: "-", leave: "leaving", left: "-" },
  performing: { allow: "-", forbid: "off", arrive: "-", arrived: "-", perform: "-", performed: "resting", react: "reacting", reacted: "-", ask: "asking", answered: "-", watch: "watching", watched: "-", takeover: "resting", reset: "resting", leave: "-", left: "-" },
  // Answering something the visitor did, then back to what she was doing.
  reacting: { allow: "-", forbid: "off", arrive: "-", arrived: "-", perform: "-", performed: "-", react: "-", reacted: "back", ask: "-", answered: "-", watch: "-", watched: "-", takeover: "resting", reset: "resting", leave: "-", left: "-" },
  // Waiting for an answer. No answer in time counts as an answer.
  asking: { allow: "-", forbid: "off", arrive: "-", arrived: "-", perform: "-", performed: "-", react: "-", reacted: "-", ask: "-", answered: "performing", watch: "-", watched: "-", takeover: "resting", reset: "resting", leave: "-", left: "-" },
  // The visitor is her test user, or has the pen. Running out of time ends it too.
  watching: { allow: "-", forbid: "off", arrive: "-", arrived: "-", perform: "-", performed: "-", react: "-", reacted: "-", ask: "-", answered: "-", watch: "-", watched: "performing", takeover: "resting", reset: "resting", leave: "-", left: "-" },
  leaving: { allow: "-", forbid: "off", arrive: "-", arrived: "-", perform: "-", performed: "-", react: "-", reacted: "-", ask: "-", answered: "-", watch: "-", watched: "-", takeover: "-", reset: "-", leave: "-", left: "away" },
};

export class Machine {
  state: State = "off";
  private back: State = "resting";

  constructor(private readonly onChange?: (state: State, event: Event) => void) {}

  /** Whether the event changed the state. If not, whoever sent it must not go ahead. */
  send(event: Event): boolean {
    const next = TABLE[this.state][event];
    if (next === "-") return false;
    if (event === "react") this.back = this.state;
    this.state = next === "back" ? this.back : next;
    this.onChange?.(this.state, event);
    return true;
  }
}

/** The state chart as a Mermaid drawing, for the docs. */
export function chart(): string {
  const lines = ["stateDiagram-v2", "  [*] --> off"];
  for (const from of STATES) {
    const byTarget = new Map<string, Event[]>();
    for (const event of EVENTS) {
      const next = TABLE[from][event];
      // "back" goes to either of the two states a reaction can start in.
      const targets = next === "-" ? [] : next === "back" ? STATES.filter((s) => TABLE[s].react === from) : [next];
      for (const to of targets) byTarget.set(to, [...(byTarget.get(to) ?? []), event]);
    }
    for (const [to, events] of byTarget) lines.push(`  ${from} --> ${to}: ${events.join(", ")}`);
  }
  return lines.join("\n");
}
