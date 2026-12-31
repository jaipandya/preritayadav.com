/** A change to a file, the way an agent sends it: the lines that were there, and what comes in their place. */
export type Patch = { line: number; old: string; new: string };

/** The one place where two versions of a file differ. */
export function diff(before: string, after: string): Patch {
  const a = before.split("\n");
  const b = after.split("\n");
  let start = 0;
  while (start < a.length && a[start] === b[start]) start++;
  let end = 0;
  while (end < Math.min(a.length, b.length) - start && a[a.length - 1 - end] === b[b.length - 1 - end]) end++;
  return { line: start + 1, old: a.slice(start, a.length - end).join("\n"), new: b.slice(start, b.length - end).join("\n") };
}

export function applyPatch(file: string, patch: Patch): string {
  const lines = file.split("\n");
  const old = patch.old.split("\n");
  const at = patch.line - 1;
  if (lines.slice(at, at + old.length).join("\n") !== patch.old) throw new Error("The patch does not fit");
  lines.splice(at, old.length, ...patch.new.split("\n"));
  return lines.join("\n");
}
