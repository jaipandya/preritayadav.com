import { useState, useCallback } from "react";
import { desk } from "./foley";
import { sounds } from "./sounds";

export function useSoundEnabled(): [boolean, () => void] {
  const [enabled, setEnabled] = useState<boolean>(() => sounds.enabled);
  const toggle = useCallback(() => {
    const on = sounds.toggle();
    setEnabled(on);
    // Turning it off is heard by lib/interfaceSounds.ts, while sound is still on.
    if (on) desk.play("switch");
  }, []);
  return [enabled, toggle];
}
