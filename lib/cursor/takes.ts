/**
 * Recordings by Prerita, one file for each act, made with the rehearsal panel in development. An act without one is
 * played as it was written. Each is downloaded when its act begins.
 */
import type { Take } from "./types";

const files = import.meta.glob<{ default: Take }>("./takes/*.json");

export const hasTake = (id: string) => `./takes/${id}.json` in files;

/** Null when there is no recording, or it does not load: the act is then played as written. */
export async function loadTake(id: string): Promise<Take | null> {
  try {
    const take = (await files[`./takes/${id}.json`]?.())?.default;
    return take?.version === 1 && Array.isArray(take.steps) ? take : null;
  } catch {
    return null;
  }
}
