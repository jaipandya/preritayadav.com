/**
 * Everything Prerita's cursor says and types (lib/cursor). Written for her as a stand-in: Prerita should read every
 * line and make it hers. Facts come from the other content modules. Do not add any that are not there.
 */
import { aboutTitle } from "./aboutContent";
import { contactEmail, contactTitle } from "./contactContent";
import { blogHeading, featuredWorkHeading, hero } from "./landingContent";
import { workTitle } from "./workListingContent";

const [role, headline] = hero.subtitle.split("\n");
const withHeadline = (text: string) => `${role}\n${text}`;

export const presence = {
  name: "Prerita",
  you: "You",
  guest: "Stakeholder",
  menuLabel: "About this cursor",
  /** While any of what she does is not her own recording. */
  aboutScripted: "This is a performance, not a live person. It shows how Prerita works.",
  /** While she plays back a recording. */
  aboutRecorded: "Really me, recorded while working on this page. Not live.",
  privacy: "What you do here stays in your browser.",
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
  voteA: { id: "a", label: "The obvious one", text: withHeadline("I make complicated things feel obvious") },
  voteB: { id: "b", label: "The banking one", text: withHeadline("Ten years of managing risk. Now I design things people trust") },
  untouched: headline,
};

const seconds = (ms: number) => (ms < 1500 ? "one second" : `${Math.round(ms / 1000)} seconds`);

export const lines = {
  /** The visitor took hold of what she was working on. */
  takeover: "all yours",
  test: {
    hello: "oh hi. didn't see you there",
    ask: "can I borrow you for a sec?",
    yes: "Sure",
    no: "Not now",
    declined: "fair. carry on, I'm just moving things around",
    task: "pretend you want to hire me. where would you click?",
    taskTouch: "pretend you want to hire me. where would you tap?",
    right: (ms: number) => `there! ${seconds(ms)}. noted`,
    wrong: "interesting. not where I expected. noted",
    timeout: "no click at all. that's a finding too",
    path: "so this was you",
    paused: (ms: number) => `you stopped here for ${seconds(ms)}. that's on me, not you`,
    slow: (ms: number) => `took you ${seconds(ms)} to find. that's on me, not you`,
    smooth: "didn't even hesitate. I'm keeping this one",
    fix: "Hire me? Let's talk",
    fixed: "better. thanks, that helped",
  },
  back: {
    fixed: "you're back! I fixed the thing you got stuck on",
    tested: "you're back! I kept thinking about your test",
    plain: "you're back! still not finished, as you can see",
    label: "Hire me? Let's talk",
    ask: "clearer?",
    yes: "Clearer",
    no: "Worse",
    onYes: "good. it stays on the maybe pile",
    onNo: "honest. I like you. back it goes",
  },
  cards: { start: "what if these were the other way round", hate: "no", more: "no no no", done: "ok. it was right the first time" },
  chai: { note: "chai, back in 5", back: "ok. chai secured", done: "where was I" },
  vote: {
    stuck: "stuck between two headlines. help?",
    chosen: "done. it's really in there now",
    build: "press Build and you'll see it on the finished page",
    none: "ok I'll sleep on it",
  },
  travel: {
    start: "26 countries and I still draw mountains like this",
    more: "we sold everything we owned and went",
    end: "best design course I ever took",
  },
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
  moments: {
    blogTypo: { wrong: "Writting & ideas", right: blogHeading, say: "...wow" },
    honest: { text: "Work I still like", back: featuredWorkHeading },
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
    whoWrote: "who wrote this",
    iWrote: "oh. me",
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
    drew: ["wait that's good", "nice line", "hey you're not bad at this"],
    deleted: ["I liked that one", "ok. ruthless. I respect it", "fair, it was filler"],
    edited: ["oh that's better than mine", "stealing that", "you write now? great, I'll draw"],
    idle: ["still there?", "take your time, I'm slow too", "psst. you can move everything here"],
    returned: ["oh you came back", "I didn't touch anything. ok, one thing", "welcome back. nothing is finished"],
    highfive: ["high five!", "yes!", "teamwork"],
  },
};
