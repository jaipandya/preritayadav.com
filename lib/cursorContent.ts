/**
 * Everything Prerita's cursor says and types (lib/cursor). Written for her as a stand-in: Prerita should read every
 * line and make it hers. Facts come from the other content modules. Do not add any that are not there.
 */
import { aboutTitle } from "./aboutContent";
import { contactEmail, contactTitle } from "./contactContent";
import { hero } from "./landingContent";
import { workTitle } from "./workListingContent";

const [role] = hero.subtitle.split("\n");
const withHeadline = (text: string) => `${role}\n${text}`;

export const presence = {
  name: "Prerita",
  you: "You",
  guest: "Stakeholder",
  menuLabel: "About this cursor",
  /** What this cursor is, in the menu. A wink, not a disclaimer, but never as if Prerita were here live. */
  about: {
    /** Another one each visit. */
    here: [
      "The cursor is hers. The hand is out for chai.",
      "She taught this cursor everything she knows. It still moves things by one pixel.",
      "Her cursor works late so she doesn't have to.",
    ],
    playing: "Her cursor plays for fun. It also keeps score.",
    away: "Her cursor stepped out. The best ideas come on walks.",
    sentAway: "You asked for white space. Her cursor respects that.",
    /** While a recording by Prerita plays. */
    recorded: "Her own hand, from an earlier afternoon.",
  },
  follow: "Follow her",
  unfollow: "Stop following",
  hide: "Send her away",
  invite: "Invite her back",
  away: "Not here right now",
  here: "On this page",
};

export const headlines = {
  original: hero.subtitle,
  first: withHeadline("I make complicated things feel obvious"),
  half: withHeadline("Crafting intuitive, human-cent"),
  short: withHeadline("I design things. Carefully."),
};

export const lines = {
  /** The visitor changed what she was working on, or a lot of the page (lib/cursor/answers.ts). */
  answers: {
    bringBack: {
      protest: ["hey, I was using that", "wait. that one was load-bearing", "that's not feedback, that's demolition"],
      done: ["there. hear me out on this one", "one more round, then we decide", "it tested well. mostly with me"],
    },
    agree: ["fair. it was doing too much", "kill your darlings, they said", "good cut. the page can breathe now"],
    giveIn: "twice. ok, that's a finding. it stays gone",
    blank: {
      look: "blank canvas. every designer's favourite fear",
      ask: "want it all back?",
      back: "Bring it back",
      keep: "Leave it empty",
      onBack: "phew. version one was fine",
      onKeep: "respect. Reset is right there when you miss it",
    },
    reset: ["fresh start. I do that weekly", "back to version one. it had charm", "clean slate. where was I"],
    letGo: ["all yours", "hands off, got it", "go on, I'm watching and learning"],
    moved: ["ok, new hierarchy. I can work with that", "aligned with nothing. I kind of like it", "you have opinions about spacing. good"],
    resized: ["that changes what people see first. sure?", "bigger is a decision too", "ok. scale does the talking now"],
    rewrote: ["clearer than mine. keeping it", "you cut my words. that's my job", "good copy is half the design. thanks"],
  },
  cards: { start: "what if these were the other way round", hate: "no", more: "no no no", done: "ok. it was right the first time" },
  chai: { note: "chai, back in 5", back: "ok. chai secured", done: "where was I" },
  /** The first once the mountains are drawn, the rest in this order after the sun and the road. */
  travel: [
    "29 countries and the sun still goes in the corner",
    "not to scale. not to anything, really",
    "I've seen real mountains, I promise",
    "drawn from memory, sorry to the mountains",
    "could be anywhere. that's the style",
  ],
  stakeholder: {
    sticky: "Can the name be BIGGER? Can it pop more?",
    name: `${hero.name.replace(/\.$/, "")}!!!`,
    sigh: "ok let's try it",
    result: "it pops. it also shouts",
    reply: "tried it. it was worse. promise.",
  },
  pixel: { start: "is it me or is this off", one: "one more", back: "one back", done: "there. nobody will ever know", alt: "...I'll know" },
  turn: {
    ask: "you try. I'll watch",
    yes: "Give me the pen",
    no: "No thanks",
    declined: "next time",
    go: "draw anything. it's your canvas",
    nothing: "blank page. I know the feeling",
    liked: "oh I like that",
    framed: "this one's going on the fridge",
  },
  talk: {
    visits: (n: number) => `visit number ${n}. at this point we should just talk`,
    ask: "say hi properly?",
    mail: contactEmail,
    later: "Maybe later",
    onLater: "I'll be here. moving things by one pixel",
  },
  /** Tic tac toe on a sheet of paper, and what she says in any game. */
  game: {
    ask: "stuck. quick game?",
    no: "Not now",
    declined: "your loss. probably",
    menu: "Play tic tac toe",
    stop: "Stop playing",
    label: "Tic tac toe",
    square: (row: number, column: number, letter: string | null) => `Row ${row}, column ${column}: ${letter ? letter.toUpperCase() : "empty"}`,
    herMove: (row: number, column: number) => `Prerita took row ${row}, column ${column}. Your turn`,
    start: "you start. draw an X or an O in a square",
    iStart: "my turn to start",
    yourO: "you're O. draw it anywhere free",
    youAreO: "ok, you're O. I'll be X",
    nudge: "your turn. just draw, right on the paper",
    outside: "inside the lines. says the designer",
    tooBig: "bold. but which square is that?",
    taken: "that one's taken",
    wrongLetter: "that's my letter. I'll count it as yours",
    scribbleX: "I'll read that as an X",
    scribbleO: "I'll read that as an O",
    hasty: "you're quick. I was still drawing",
    blocked: ["not so fast", "saw that", "nice try"],
    you: ["ok you got me", "how did I not see that", "well played. I blame the grid"],
    her: ["ha! three in a row", "aligned. it's what I do", "that's mine. sorry, not sorry"],
    draw: ["a draw. very balanced composition", "nobody wins. classic design review", "a draw. we'd work well together"],
    score: (you: number, her: number) => (you === her ? `that's ${you} all` : you > her ? `${you} to ${her} for you. noted` : `${her} to ${you} for me. just saying`),
    again: "again?",
    yes: "Again",
    enough: "Enough",
    bye: "good game. back to work",
    gone: "I'll put this away for now",
  },
  dots: {
    menu: "Play dots and boxes",
    label: "Dots and boxes",
    line: (across: boolean, row: number, column: number, who: string | null) => `Line ${across ? "across" : "down"}, row ${row}, ${across ? "column" : "dot"} ${column}: ${who === "you" ? "yours" : who === "her" ? "Prerita's" : "free"}`,
    count: (you: number, her: number) => `You ${you}, Prerita ${her}`,
    placed: (who: string, boxes: number) => `${who === "you" ? "You" : "Prerita"} drew a line${boxes ? ` and closed ${boxes === 1 ? "a box" : "two boxes"}` : ""}.`,
    start: "you start. join two dots. close a box, go again",
    iStart: "my turn to start. close a box and you go again",
    tooLong: "one line at a time. two dots",
    unclear: "which two dots? straight across or down",
    taken: "that line's already there",
    youClosed: ["nice. go again", "neat little frame. go again", "ok, that box is yours. again"],
    giving: ["ugh. take it", "I don't love this move", "no good options. classic trade-off"],
    you: ["you out-gridded a designer. respect", "ok, you own more boxes than me", "you win. I'm adding this to my research"],
    her: ["boxes are kind of my job", "mine. I've been drawing frames for years", "that's what a good grid does"],
  },
  moments: {
    star: "me, being subtle",
    straight: "was that always crooked",
    smaller: "smaller?",
    bigger: "bigger?",
    same: "same.",
    purple: "purple?",
    noPurple: "no purple",
    coffee: "oops",
    soFar: { text: `${workTitle} (so far)`, say: "more accurate" },
    counting: ["1", "2", "3", "ok good, still there"],
    still: "still true",
    hello: { text: aboutTitle.replace("Hi,", "Hello,"), say: "too formal" },
    sayHi: { text: "Say hi", back: contactTitle, say: "maybe" },
    arrow: "this one works, I check it a lot",
    gap: "24. nice",
    scratch: "nope",
    guide: "lined up. finally",
    moved: "you moved something last time. I left it there",
    late: "it's late. why are we both awake",
    monday: "monday. tidying",
    zzz: "z z z",
    awake: "I was thinking",
    plane: "ok back to work",
    pop: "can we make it pop",
    popReply: "we talked about this",
  },
  reactions: {
    moved: ["ooh, better there?", "huh. I'd never have put it there", "bold. leave it"],
    resized: ["you scaled it. now everything else has to answer", "size is hierarchy. noted", "hm. now it wants attention"],
    wrote: ["real copy. better than lorem ipsum", "writing on my wall. go on", "I'll leave that in the handoff"],
    undid: ["changed your mind? same, daily", "undo. best button ever designed", "and it's back. good instinct"],
    drew: ["wait that's good", "nice line", "hey you're not bad at this"],
    deleted: ["I liked that one", "ok. ruthless. I respect it", "fair, it was filler"],
    edited: ["oh that's better than mine", "stealing that", "you write now? great, I'll draw"],
    idle: ["still there?", "take your time, I'm slow too", "psst. you can move everything here"],
    returned: ["oh you came back", "I didn't touch anything. ok, one thing", "welcome back. nothing is finished"],
    highfive: ["high five!", "yes!", "teamwork"],
  },
};
