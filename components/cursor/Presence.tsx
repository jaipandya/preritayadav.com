import { useCallback, useRef, useState } from "react";
import { Img } from "@/components/ui/Img";
import { colors } from "@/lib/colors";
import { presence } from "@/lib/cursorContent";
import type { Show } from "@/lib/cursor/show";
import { useDismiss } from "@/lib/useDismiss";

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
        {/* The button says who it is. */}
        <Img src="/prerita-avatar.webp" alt="" width={36} height={36} sizes="36px" priority />
      </button>
      {open && (
        <div className="pc-menu">
          <p><b>{presence.name}</b> {status}</p>
          <p>{show.recorded ? presence.aboutRecorded : presence.aboutScripted} {presence.privacy}</p>
          <div>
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
