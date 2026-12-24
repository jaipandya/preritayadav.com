# Prerita's cursor

A second cursor on the sketch pages, named Prerita, that works on the canvas while someone visits: it tries headlines, moves cards, draws, asks for help and answers what the visitor does. The visitor's own cursor is named "You".

It is a performance, not a live person, and the menu behind her face in the corner says so (`public/prerita-avatar.webp`, cut from the watercolour on the rendered About page). Nothing the visitor does leaves their browser. Every line she says is in `lib/cursorContent.ts`, a stand-in until Prerita has made it hers.

## Rules

- **Her work is never saved.** What she changes is a preview on top of the shape (`Editor.setPreview`). The store, undo, the saved canvas and Build do not see it. One exception: the headline the visitor chooses in scene 5 is a normal change, because it is the visitor's.
- **Shapes belong to the visitor.** When they take hold of a shape she is working on, she lets go.
- **She is an extra.** If anything in her code fails, she disappears and the canvas goes on.
- **No timers in what she does.** Every step waits for animation frames (`Director.frame`), so all of it can be paused and cut short at any moment.

## State chart

Made from the table in `lib/cursor/machine.ts`, which has an answer for every event in every state. Change the table, then paste what `chart()` returns here (`bun test` checks it).

```mermaid
stateDiagram-v2
  [*] --> off
  off --> away: allow
  away --> off: forbid
  away --> arriving: arrive
  arriving --> off: forbid
  arriving --> resting: arrived
  arriving --> leaving: leave
  resting --> off: forbid
  resting --> performing: perform
  resting --> reacting: react
  resting --> leaving: leave
  performing --> off: forbid
  performing --> resting: performed, takeover, reset
  performing --> reacting: react
  performing --> asking: ask
  performing --> watching: watch
  reacting --> off: forbid
  reacting --> resting: reacted, takeover, reset
  reacting --> performing: reacted
  asking --> off: forbid
  asking --> performing: answered
  asking --> resting: takeover, reset
  watching --> off: forbid
  watching --> performing: watched
  watching --> resting: takeover, reset
  leaving --> off: forbid
  leaving --> away: left
```

`forbid` is the visitor sending her away, a device that asks for less motion, or an error. `takeover` is the visitor taking hold of a shape she is working on, or deleting it. `answered` and `watched` also happen when time runs out.

## Everything else that can happen

| Case | What happens | Where |
|---|---|---|
| Tab hidden, build window open | Everything stands still, then goes on | `Show.isPaused` |
| Back after 15 seconds or more in another tab | She may say something | `Show.listen` |
| Visitor types, drags or draws | She finishes her step, then waits | `Show.visitorBusy` |
| Visitor grabs, edits or deletes her shape | The act ends and the shape is as it was | `takeover` |
| Reset | The act ends. Shapes get new ids, so she looks them up by `variationId` | `reset`, `Stage.find` |
| What she needs is not on the page, or off screen | The act is not chosen | `Show.fits`, `Show.shows` |
| Visitor scrolls away from her | Her name stays at the edge of the canvas. Pressing it goes to her | `CursorLayer` |
| No answer to a question, or "not now" | She goes on without it | `Director.ask` |
| A link is pressed in the user test | It is the answer, and the page stays | `lib/cursor/links.ts` |
| Going to another page in the middle of an act | It ends. A scene counts as seen after 8 seconds | `Show.act` |
| `/meta`, `/blog`, 404, `/rendered` | She does not come | `pageKind` |
| Touch screens | No "You" tag, because a finger is only there while it taps. A tap on her is a high five. In the user test she looks at the taps and the time | `YouTag`, `Show.touchHer`, `Director.tap` |
| Phones | Notes are larger, a "pixel" is three, and she does three things a stay, not four | `isSmall` |
| Any screen, also a phone on its side | What she says is moved until all of it is on the canvas, clear of the toolbar | `lib/cursor/place.ts` |
| The phone turns, zooms or scrolls in the middle of something | Everything is measured from the page at every frame, so she goes on | `CursorLayer` |
| She lent the pen and was interrupted | The visitor can scroll again | `scene-09-your-turn` |
| Less motion asked for | She does not come, and there is no menu | `Show.offered` |
| Two tabs | They share one memory, and the hidden one stands still | `lib/cursor/memory.ts` |
| Storage blocked or unreadable | Counts as a first visit | `parseMemory` |
| A recording is missing or does not load | The written version plays | `lib/cursor/takes.ts` |
| Eleventh visit and later | The scene seen longest ago | `nextInOrder` |

## Visits

A visit ends after 30 minutes without the visitor. Each visit shows one new scene (`scenes.ts`), on the home page, and up to four things in one stay (three on a phone) with small moments in between (`moments.ts`). No small moment comes back until all that fit the page were seen. One in twenty is a rare one. Answers to the visitor are in `reactions.ts`, three for each thing they can do.

## Rehearsing and recording

Run `bun dev` and open `/?rehearse`. The panel plays any act, opens the site as visit 1 to 11, and records. It is not in the built site.

To record: press Record next to an act, wait for the countdown, and work with the normal tools. Press `/` to say something, like the cursor chat in Figma. Stop, watch it, save it. The recording lands in `lib/cursor/takes/<act>.json` and plays instead of the written version from then on. The canvas goes back to how it was. Questions and user tests after an act always run by themselves.

Positions are measured from a shape, so recordings survive small layout changes. Record an act again when its shape is redesigned.
