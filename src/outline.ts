// The lines of a text, with those indented beneath each.

import type { Fraction } from "./fraction.ts";

export interface Line {
  /** Its number in the file. */
  at: number;
  text: string;
  under: Line[];
}

export interface Problem {
  text: string;
  /** The lines it is about. */
  at: number[];
  /** The parts it is about, for a view to point at. */
  parts?: string[];
  /** Space that two parts both take up. */
  shared?: Record<"x" | "y" | "z", [Fraction, Fraction]>[];
}

/** One message said of several lines is said once. */
export function told(problems: Problem[], text: string, at: number[]): void {
  const same = problems.find((p) => p.text === text);
  if (!same) problems.push({ text, at: [...new Set(at)] });
  else same.at = [...new Set([...same.at, ...at])].sort((a, b) => a - b);
}

/** The name that was probably meant: one or two letters away. */
export function meant(word: string, names: Iterable<string>): string {
  let best: [number, string] = [Math.min(3, Math.ceil(word.length / 2)), ""];
  for (const name of names) {
    let row = Array.from({ length: name.length + 1 }, (_, i) => i);
    for (const [i, c] of [...word].entries())
      row = row.reduce<number[]>((next, up, j) => (next.push(j ? Math.min(up + 1, next[j - 1]! + 1, row[j - 1]! + (name[j - 1] === c ? 0 : 1)) : i + 1), next), []);
    if (row.at(-1)! < best[0]) best = [row.at(-1)!, name];
  }
  return best[1] ? ` Is it "${best[1]}" that is meant?` : "";
}

export function outline(source: string): { lines: Line[]; problems: Problem[] } {
  const top: Line = { at: 0, text: "", under: [] };
  const problems: Problem[] = [];
  const open = [top]; // the line that each depth is beneath
  source.split(/\r?\n/).forEach((raw, i) => {
    const text = raw.trim().replace(/\s+/g, " ");
    const at = i + 1;
    if (!text || text.startsWith("#")) return;
    const lead = raw.slice(0, raw.length - raw.trimStart().length);
    if (/[^ ]/.test(lead)) return void problems.push({ text: "This line is indented with something other than spaces.", at: [at] });
    const depth = lead.length / 2;
    if (!Number.isInteger(depth) || depth >= open.length)
      return void problems.push({
        text: `This line is indented by ${lead.length} spaces, so it is not clear what it is under. Each level is two spaces more than the line it belongs to.`,
        at: [at],
      });
    const line: Line = { at, text, under: [] };
    open[depth]!.under.push(line);
    open.length = depth + 1;
    open.push(line);
  });
  return { lines: top.under, problems };
}
