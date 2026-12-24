import { useCallback, useRef, useState } from "react";
import { colors } from "@/lib/colors";
import { lines, presence } from "@/lib/cursorContent";
import { readMemory } from "@/lib/cursor/memory";
import type { Show } from "@/lib/cursor/show";
import { useDismiss } from "@/lib/useDismiss";
import { Face } from "./Face";

function about(show: Show): string {
  const { here, playing, away, sentAway, recorded } = presence.about;
  const { stage } = show.director;
  if (show.machine.state === "off") return sentAway;
  if (stage.board) return playing;
  if (!stage.visible) return away;
  return show.recorded ? recorded : here[readMemory().visits % here.length];
}

/** Her face in the corner, like in a design tool. Opens what this is, and how to follow her or send her away. */
export function Presence({ show }: { show: Show }) {
  const { stage } = show.director;
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setOpen(false), []);
  useDismiss(ref, open, close);
  const sentAway = show.machine.state === "off";
  const status = sentAway || !stage.visible ? presence.away : presence.here;
  const act = (fn: () => void) => () => {
    fn();
    setOpen(false);
  };

  return (
    <div ref={ref} className="pc-presence">
      <button type="button" className="pc-face" style={{ borderColor: colors.prerita }} data-away={!stage.visible} data-sound="fold" aria-expanded={open} aria-label={`${presence.menuLabel}. ${presence.name}: ${status}`} onClick={() => setOpen(!open)}>
        <Face />
      </button>
      {open && (
        <div className="pc-menu">
          <p><b>{presence.name}</b></p>
          <p>{about(show)}</p>
          <div>
            {stage.board ? (
              <button type="button" onClick={act(() => show.stopGame())}>{lines.game.stop}</button>
            ) : (
              <>
                <button type="button" onClick={act(() => show.startGame("letters"))}>{lines.game.menu}</button>
                <button type="button" onClick={act(() => show.startGame("dots"))}>{lines.dots.menu}</button>
              </>
            )}
            {stage.visible && <button type="button" onClick={act(() => show.follow(!stage.following))}>{stage.following ? presence.unfollow : presence.follow}</button>}
            {sentAway ? (
              <button type="button" onClick={act(() => show.invite())}>{presence.invite}</button>
            ) : (
              <button type="button" onClick={act(() => show.hide())}>{presence.hide}</button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
