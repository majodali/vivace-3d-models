// Sentences: "its bottom touches the body's top". The same ones are used for relations
// and for checks. A sentence is read in every way it can be. One way is right, none is
// a fault, and two is a fault as well: the author is told both.

import { meant } from "./outline.ts";
import { type Amount, readAmount, say, unitWords } from "./units.ts";

export const sides = ["left", "right", "front", "back", "bottom", "top"] as const;
export type Side = (typeof sides)[number];
export type Axis = "x" | "y" | "z";
export const axisOf: Record<Side, Axis> = { left: "x", right: "x", front: "y", back: "y", bottom: "z", top: "z" };
export const alongAxis: Record<Axis, string> = { x: "left to right", y: "front to back", z: "up and down" };

const directions = {
  "right of": "right", "left of": "left", behind: "back", "in front of": "front", above: "top", below: "bottom",
} as const;
export type Direction = keyof typeof directions;
/** The side that lies in a direction. */
export const toward = (d: Direction): Side => directions[d];

export interface Place { of: string; side: Side }
/** Something with an amount: a number, a size by its name, or the mass of it all. */
export type Term = { is: "number"; amount: Amount } | { is: "size"; name: string } | { is: "mass" };
export type Compare = "is" | "is at least" | "is at most" | "is more than" | "is less than";

export type Sentence =
  | { form: "level"; pairs: [Place, Place][] }
  | { form: "touches"; a: Place; b: Place }
  | { form: "apart"; a: Place; by: Term; direction: Direction; b: Place }
  | { form: "inset"; by: Term; which: "inside" | "outside"; pairs: [Place, Place][] }
  | { form: "centred"; a: string; b: string; axes: Axis[] }
  | { form: "compare"; a: Term; how: Compare; b: Term }
  | { form: "no overlap" };

/** What the names in a sentence can mean. */
export interface Names {
  part(name: string): string | undefined;
  size(name: string): boolean;
  /** Every name there is, to tell which one was meant. */
  all?: { parts: string[]; sizes: string[] };
  /** What "its" and "it" are, beneath a part. */
  its?: string;
}

/** Words, with a possessive and a comma as words of their own. */
export const words = (text: string): string[] =>
  text.replace(/’/g, "'").replace(/s'(?=\s|,|$)/g, "s 's").replace(/'s\b/g, " 's").replace(/,/g, " , ").trim().split(/\s+/);

/** The reverse, for messages. */
export const spoken = (ws: string[]): string => ws.join(" ").replace(/ ('s|,)/g, "$1");

/** Words that build sentences, so no name has one in it. A side is not one: "left arm" is a good name, and "left" is not. */
export const reserved = new Set<string>([
  ...unitWords, "is", "are", "of", "it", "its", "and", "the", "a", "an", "touches", "touch", "level",
  "above", "below", "behind", "centred", "from", "to", "for", "last", "mass", "overall", "with", "each",
]);

const listed = (xs: string[]): string => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs.at(-1)}`);

/** How far a reading got before it failed: the furthest one is the one worth telling. */
class Notes {
  best = -1;
  text = "";
  tell(far: number, text: string): undefined {
    if (far > this.best) [this.best, this.text] = [far, text];
    return undefined;
  }
}

export function readSentence(text: string, names: Names): { sentence: Sentence } | { problem: string } {
  const ws = words(text);
  const notes = new Notes();
  const found: Sentence[] = [];
  const add = (s: Sentence | undefined) => { if (s && !found.some((f) => key(f) === key(s))) found.push(s); };

  if (spoken(ws) === "no parts overlap") return { sentence: { form: "no overlap" } };

  for (let i = 1; i < ws.length; i++) {
    const [before, after] = [ws.slice(0, i), ws.slice(i)];
    const starts = (phrase: string) => phrase.split(" ").every((w, k) => after[k] === w) && after.slice(phrase.split(" ").length);
    const is = starts("is") || starts("are");
    const touching = starts("touches") || starts("touch");
    if (touching) add(touches(before, touching));
    if (!is) continue;
    const level = after.slice(1, 3).join(" ") === "level with" && after.slice(3);
    if (level) { add(levelWith(before, level)); continue; }
    const centred = after.slice(1, 3).join(" ") === "centred on" && after.slice(3);
    if (centred) { add(centredOn(before, centred)); continue; }
    for (let j = 1; j < is.length; j++) {
      for (const d of Object.keys(directions) as Direction[]) {
        const dw = d.split(" ");
        if (dw.every((w, k) => is[j + k] === w)) add(apart(before, is.slice(0, j), d, is.slice(j + dw.length)));
      }
      if (is[j] === "inside" || is[j] === "outside") add(inset(before, is.slice(0, j), is[j] as "inside", is.slice(j + 1)));
    }
    add(compare(before, after));
  }

  if (found.length === 1) return { sentence: found[0]! };
  if (found.length) return { problem: `"${text}" can be read in ${found.length} ways: ${found.map((f) => `"${tell(f)}"`).join(", or ")}.` };
  return {
    problem: notes.text
      ? `"${text}" cannot be read: ${notes.text}`
      : `"${text}" is not a sentence this version can read. It reads "A touches B", "A is level with B", "A is 9 mm above B" (or below, right of, left of, in front of, behind), "it is 9 mm inside B's left", "it is centred on B", "gap is at least 250 mm".`,
  };

  function part(ws: string[], far: number): string | undefined {
    const name = (ws[0] === "the" ? ws.slice(1) : ws).join(" ");
    if (!name) return undefined;
    if (name === "it") return names.its ?? notes.tell(far, `"it" has nothing to stand for here.`);
    return names.part(name) ?? notes.tell(far, `there is no part called "${name}".${meant(name, names.all?.parts ?? [])}`);
  }

  /** "the body's left, right and front"; with no sides after it, the same sides as the other's. */
  function places(ws: string[], far: number): { of: string; sides: Side[] } | undefined {
    const own = ws[0] === "its";
    const at = own ? 0 : ws.lastIndexOf("'s");
    if (at < 0) return notes.tell(far, `"${spoken(ws)}" does not say which side. Say "the ${ws.filter((w) => w !== "the").join(" ")}'s top", or another side.`);
    const of = own ? (names.its ?? notes.tell(far, `"its" has nothing to stand for here.`)) : part(ws.slice(0, at), far);
    if (!of) return undefined;
    const list = ws.slice(at + 1);
    const got: Side[] = [];
    for (let k = 0; k < list.length; k++) {
      const between = k % 2 === 1;
      const last = k === list.length - 2;
      if (between ? list[k] !== (last ? "and" : ",") : !(sides as readonly string[]).includes(list[k]!))
        return notes.tell(far + 1, `"${spoken(list)}" is not a side or a list of them. A box has ${listed([...sides])}.`);
      if (!between) got.push(list[k] as Side);
    }
    if (list.length && list.length % 2 === 0) return notes.tell(far + 1, `"${spoken(list)}" is not a side or a list of them.`);
    const twice = got.find((s, k) => got.indexOf(s) !== k);
    if (twice) return notes.tell(far + 1, `${twice} is said twice.`);
    return { of, sides: got };
  }

  function one(ws: string[], far: number): Place | undefined {
    const p = places(ws, far);
    if (!p) return undefined;
    if (p.sides.length === 1) return { of: p.of, side: p.sides[0]! };
    return notes.tell(far + 1, `"${spoken(ws)}" should be one side.`);
  }

  function term(ws: string[], far: number): Term | undefined {
    const amount = readAmount(ws);
    if (amount) return { is: "number", amount };
    const name = (ws[0] === "the" ? ws.slice(1) : ws).join(" ");
    if (names.size(name)) return { is: "size", name };
    if (name === "mass") return { is: "mass" };
    if (/^-?\d/.test(ws[0] ?? "")) return notes.tell(far, `"${spoken(ws)}" is not an amount. The units are ${unitWords.join(", ")}.`);
    return notes.tell(far, `there is no size called "${name}".${meant(name, names.all?.sizes ?? [])}`);
  }

  function touches(a: string[], b: string[]): Sentence | undefined {
    const [p, q] = [one(a, 1), one(b, 2)];
    if (!p || !q) return undefined;
    if (axisOf[p.side] !== axisOf[q.side] || p.side === q.side)
      return notes.tell(5, `a ${p.side} cannot touch a ${q.side} from outside. Sides that touch face each other, as a top and a bottom do.`);
    return { form: "touches", a: p, b: q };
  }

  function levelWith(a: string[], b: string[]): Sentence | undefined {
    const [p, q] = [places(a, 1), places(b, 2)];
    if (!p || !q) return undefined;
    if (!p.sides.length) return notes.tell(3, `"${spoken(a)}" does not say which side.`);
    const others = q.sides.length ? q.sides : p.sides;
    if (others.length !== p.sides.length || (q.sides.length > 1 && others.some((s, k) => s !== p.sides[k])))
      return notes.tell(4, `it is not clear which side goes with which. Say them one at a time.`);
    const across = p.sides.findIndex((s, k) => axisOf[s] !== axisOf[others[k]!]);
    if (across >= 0) return notes.tell(5, `a ${p.sides[across]} and a ${others[across]} do not lie the same way, so they cannot be level.`);
    return { form: "level", pairs: p.sides.map((side, k) => [{ of: p.of, side }, { of: q.of, side: others[k]! }]) };
  }

  function apart(a: string[], by: string[], direction: Direction, b: string[]): Sentence | undefined {
    const amount = term(by, 1);
    const [p, q] = [one(a, 2), one(b, 3)];
    if (!p || !q || !amount) return undefined;
    const axis = axisOf[toward(direction)];
    const off = [p, q].find((x) => axisOf[x.side] !== axis);
    if (off) return notes.tell(6, `"${direction}" is said of places that lie ${alongAxis[axis]}, and a ${off.side} does not.`);
    return { form: "apart", a: p, by: amount, direction, b: q };
  }

  function inset(a: string[], by: string[], which: "inside" | "outside", b: string[]): Sentence | undefined {
    const amount = term(by, 1);
    const q = places(b, 3);
    if (!amount || !q) return undefined;
    if (!q.sides.length) return notes.tell(4, `"${spoken(b)}" does not say which side.`);
    if (a.includes("'s") || a[0] === "its") {
      const p = one(a, 2);
      if (!p) return undefined;
      if (q.sides.length > 1 || axisOf[p.side] !== axisOf[q.sides[0]!]) return notes.tell(5, `a ${p.side} cannot be ${which} ${listed(q.sides.map((s) => "a " + s))}.`);
      return { form: "inset", by: amount, which, pairs: [[p, { of: q.of, side: q.sides[0]! }]] };
    }
    const whole = part(a, 2);
    if (!whole) return undefined;
    return { form: "inset", by: amount, which, pairs: q.sides.map((side) => [{ of: whole, side }, { of: q.of, side }]) };
  }

  function centredOn(a: string[], rest: string[]): Sentence | undefined {
    const comma = rest.indexOf(",");
    const p = part(a, 1);
    const q = part(comma < 0 ? rest : rest.slice(0, comma), 2);
    if (!p || !q) return undefined;
    const said = comma < 0 ? "" : rest.slice(comma + 1).join(" ");
    const axes = said ? said.split(/ , | and (?!down)/).map((s) => (Object.keys(alongAxis) as Axis[]).find((x) => alongAxis[x] === s.trim())) : (["x", "y", "z"] as Axis[]);
    if (axes.includes(undefined)) return notes.tell(4, `"${said}" is not a direction. Say ${listed(Object.values(alongAxis).map((d) => `"${d}"`)).replace(" and ", " or ")}.`);
    return { form: "centred", a: p, b: q, axes: axes as Axis[] };
  }

  function compare(a: string[], after: string[]): Sentence | undefined {
    const how = (["is at least", "is at most", "is more than", "is less than", "is"] as Compare[]).find((h) =>
      h.split(" ").every((w, k) => after[k] === w));
    if (!how || a.includes("'s") || a[0] === "its" || a[0] === "it") return undefined; // said of places, so not of amounts
    const p = term(a, 0);
    const q = p && term(after.slice(how.split(" ").length), 1);
    return p && q ? { form: "compare", a: p, how, b: q } : undefined;
  }
}

const key = (s: Sentence): string => tell(s);
const sayPlace = (p: Place): string => `${p.of}'s ${p.side}`;
export const sayTerm = (t: Term): string =>
  t.is === "size" ? t.name : t.is === "mass" ? "mass" : say(t.amount.value, t.amount.unit);

/** A sentence in full, with nothing left to infer. */
export function tell(s: Sentence): string {
  switch (s.form) {
    case "level": return s.pairs.map(([a, b]) => `${sayPlace(a)} is level with ${sayPlace(b)}`).join("; ");
    case "touches": return `${sayPlace(s.a)} touches ${sayPlace(s.b)}`;
    case "apart": return `${sayPlace(s.a)} is (${sayTerm(s.by)}) ${s.direction} ${sayPlace(s.b)}`;
    case "inset": return s.pairs.map(([a, b]) => `${sayPlace(a)} is (${sayTerm(s.by)}) ${s.which} ${sayPlace(b)}`).join("; ");
    case "centred": return `${s.a} is centred on ${s.b}, ${s.axes.map((x) => alongAxis[x]).join(", ")}`;
    case "compare": return `${sayTerm(s.a)} ${s.how} ${sayTerm(s.b)}`;
    case "no overlap": return "no parts overlap";
  }
}
