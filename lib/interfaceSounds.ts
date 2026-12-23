import { desk } from "./foley";
import { getSnapshot, subscribe } from "./buildSession";
import { DESK, type DeskSoundName } from "./recordings";

const PRESSABLE = "a[href], button:not(:disabled)";
const pressable = (target: EventTarget | null) => (target instanceof Element ? target.closest<HTMLElement>(PRESSABLE) : null);

/** A page of the site turns like a page. Anything that opens elsewhere slides away. */
export const linkSound = (href: string): DeskSoundName => (/^(https?:|mailto:|tel:)/.test(href) ? "slide" : "page");

/** An element can name its sound with `data-sound`. Otherwise links turn a page and buttons are a tap on wood. */
function soundOf(element: HTMLElement): DeskSoundName {
  const named = element.dataset.sound;
  if (named && named in DESK) return named as DeskSoundName;
  const href = element.getAttribute("href");
  return href ? linkSound(href) : "tap";
}

/**
 * Gives every link and button on the page a sound, with one set of listeners. New buttons need nothing.
 * A click event covers mouse, touch and keyboard alike. Returns a cleanup function.
 */
export function attachInterfaceSounds(): () => void {
  const onClick = (e: MouseEvent) => {
    const element = pressable(e.target);
    if (element) desk.play(soundOf(element));
  };
  // The file is fetched when a press is likely, so reading a page downloads no sound.
  const onNear = (e: Event) => {
    if (pressable(e.target)) desk.ready();
  };
  const near = ["pointerover", "pointerdown", "focusin"] as const;

  let { phase } = getSnapshot();
  const offBuild = subscribe(() => {
    const before = phase;
    ({ phase } = getSnapshot());
    if (phase === before) return;
    if (phase === "done") desk.play("block");
  });

  // While capturing, so a sound is on its way before the page changes or sound is turned off.
  document.addEventListener("click", onClick, true);
  for (const name of near) document.addEventListener(name, onNear, { capture: true, passive: true });
  return () => {
    offBuild();
    document.removeEventListener("click", onClick, true);
    for (const name of near) document.removeEventListener(name, onNear, true);
  };
}
