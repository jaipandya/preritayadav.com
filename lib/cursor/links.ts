/** In a user test, pressing a link on the canvas is an answer: she takes it, and the page stays. */
let taker: ((href: string) => boolean) | null = null;

export function setLinkTaker(next: typeof taker) {
  taker = next;
}

/** Whether the press was taken, so it must not open the link. */
export const takeLink = (href: string) => taker?.(href) ?? false;
