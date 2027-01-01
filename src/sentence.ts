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

export type Kind = "box" | "ball" | "cylinder" | "pushed" | "spun";
export const aKind: Record<Kind, string> = { box: "a box", ball: "a ball", cylinder: "a cylinder", pushed: "an outline that is pushed", spun: "an outline that is spun" };
/** A side of something. Of a cylinder it can be said as its axis, which is then meant in the direction that the side
 *  lies in, or as its round side, which is then meant where it comes furthest that way. Of an outline it can be one of its lines. What `side` then
 *  says is only which of the three directions the line has one place in. */
export interface Place { of: string; side: Side; as?: "axis" | "side"; line?: string }
/** The opposite, for telling which way something is off. */
export const opposite: Record<Direction, Direction> = {
  "right of": "left of", "left of": "right of", behind: "in front of", "in front of": "behind", above: "below", below: "above",
};
export type Measure = "wide" | "deep" | "high";
/** Something with an amount: a number, a size by its name, or a measure of the model or of a part. */
export type Term =
  | { is: "number"; amount: Amount } | { is: "size"; name: string } | { is: "mass" }
  | { is: "overall"; which: Measure } | { is: "volume"; of: string } | { is: "surface"; of: string };
export type Compare = "is" | "is at least" | "is at most" | "is more than" | "is less than";

export type Sentence =
  | { form: "level"; pairs: [Place, Place][] }
  | { form: "touches"; a: Place; b: Place }
  /** A ball, against the middle of a side. */
  | { form: "touches middle"; a: string; b: Place }
  | { form: "apart"; a: Place; how: Compare; by: Term; direction: Direction; b: Place }
  /** So far that way, and it is not said how far: "is behind" is not level. */
  | { form: "beyond"; a: Place; direction: Direction; b: Place }
  | { form: "inset"; how: Compare; by: Term; which: "inside" | "outside"; pairs: [Place, Place][] }
  /** Two parts, by the shortest way between them. */
  | { form: "away"; a: string; how: Compare; by: Term; b: string }
  /** How big a part is, or every part. "long" is the longest way. */
  | { form: "long"; of?: string; how: Compare; by: Term; which: Measure | "long" }
  | { form: "centred"; a: string; b: string; axes: Axis[] }
  | { form: "compare"; a: Term; how: Compare; b: Term }
  /** Says which edge to round, and nothing on its own. */
  | { form: "meets"; a: Place; b: Place }
  | { form: "no overlap" }
  | { form: "no float" };

/** What the names in a sentence can mean. */
export interface Names {
  part(name: string): string | undefined;
  size(name: string): boolean;
  /** Every name there is, to tell which one was meant. */
  all?: { parts: string[]; sizes: string[] };
  /** What it is. A part that is made from several shapes is none of them, and "made". */
  kind?(name: string): Kind | "made" | undefined;
  /** Which way a cylinder's axis runs, or what an outline is spun round or pushed along. And whether it has no ends. */
  along?(name: string): Axis | undefined;
  endless?(name: string): boolean;
  /** Of an outline, its lines. `square`: the one direction that a line has a place in, if it has one. And what it is if it has none. */
  lines?(name: string): { name: string; square?: Axis; is?: string }[] | undefined;
  /** Of a part that is made from several shapes, their names. */
  madeFrom?(name: string): string[] | undefined;
  /** Is it cut away, so that its sides face into it? */
  hollow?(name: string): boolean;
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
  ...unitWords, "meets", "meet", "is", "are", "of", "it", "its", "and", "the", "a", "an", "touches", "touch", "level",
  "above", "below", "behind", "centred", "from", "to", "for", "last", "mass", "overall", "with", "each", "every", "at",
]);

/** All of them, however many. */
export const listed = (xs: string[]): string => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs.at(-1)}`);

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
  if (spoken(ws) === "no parts float") return { sentence: { form: "no float" } };

  for (let i = 1; i < ws.length; i++) {
    const [before, after] = [ws.slice(0, i), ws.slice(i)];
    const starts = (phrase: string) => phrase.split(" ").every((w, k) => after[k] === w) && after.slice(phrase.split(" ").length);
    const is = starts("is") || starts("are");
    const touching = starts("touches") || starts("touch");
    if (touching) add(touching.slice(0, 3).join(" ") === "the middle of" ? touchesMiddle(before, touching.slice(3)) : touches(before, touching));
    const meeting = starts("meets") || starts("meet");
    if (meeting) add(meets(before, meeting));
    if (!is) continue;
    const level = after.slice(1, 3).join(" ") === "level with" && after.slice(3);
    if (level) { add(levelWith(before, level)); continue; }
    const centred = after.slice(1, 3).join(" ") === "centred on" && after.slice(3);
    if (centred) { add(centredOn(before, centred)); continue; }
    const limit = (["at least", "at most", "more than", "less than"] as const).find((h) => is.slice(0, 2).join(" ") === h);
    const how: Compare = limit ? `is ${limit}` : "is";
    const said = limit ? is.slice(2) : is;
    for (let j = 0; j < said.length; j++) {
      const [by, rest] = [said.slice(0, j), said.slice(j)];
      for (const d of Object.keys(directions) as Direction[]) {
        const dw = d.split(" ");
        if (!dw.every((w, k) => rest[k] === w)) continue;
        if (j) add(apart(before, how, by, d, rest.slice(dw.length)));
        else if (!limit) add(beyond(before, d, rest.slice(dw.length)));
      }
      if (j && (rest[0] === "inside" || rest[0] === "outside")) add(inset(before, how, by, rest[0], rest.slice(1)));
      if (j && rest[0] === "from") add(away(before, how, by, rest.slice(1)));
    }
    if (["wide", "deep", "high", "long"].includes(said.at(-1)!)) add(long(before, how, said.slice(0, -1), said.at(-1) as "long"));
    add(compare(before, after));
  }

  if (found.length === 1) return { sentence: found[0]! };
  if (found.length) return { problem: `"${text}" can be read in ${found.length} ways: ${found.map((f) => `"${tell(f)}"`).join(", or ")}.` };
  return {
    problem: notes.text
      ? `"${text}" cannot be read: ${notes.text}`
      : `"${text}" is not a sentence this version can read. It reads "A touches B", "A is level with B", "A is 9 mm above B" (or below, right of, left of, in front of, behind), "it is 9 mm inside B's left", "it is centred on B", "gap is at least 250 mm", "A is at least 800 mm from B", "every part is at most 2 m long".`,
  };

  function part(ws: string[], far: number): string | undefined {
    const name = (ws[0] === "the" ? ws.slice(1) : ws).join(" ");
    if (!name) return undefined;
    if (name === "it") return names.its ?? notes.tell(far, `"it" has nothing to stand for here.`);
    const all = names.all?.parts ?? [];
    const first = all.find((p) => p.startsWith(`${name} `) && /^\d+$/.test(p.slice(name.length + 1)));
    return names.part(name) ?? notes.tell(far, `there is no part called "${name}".${first ? ` There is "${first}". Where a pattern makes them, the one that it is making is "${name} {n}".` : meant(name, all)}`);
  }

  /** Its sides have places of their own. Those of a part made from several shapes do not: it is not said whose top is meant. */
  function single(name: string | undefined, far: number): string | undefined {
    if (!name || names.kind?.(name) !== "made") return name;
    const from = names.madeFrom?.(name) ?? [];
    return notes.tell(far + 1, `${name} is made from ${from.length > 1 ? "several shapes" : "a shape"}, so say it of ${from.length > 1 ? "one of them" : "that"}: ${from.length > 4 ? `${from.slice(0, 4).join(", ")} and so on` : listed(from)}.`);
  }
  /** Which way something has no place of its own: along the axis if it is the axis that is spoken of, or if there are no ends. */
  function nowhere(of: string, as?: Place["as"]): Axis | undefined {
    return as || names.endless?.(of) ? names.along?.(of) : undefined;
  }
  function placed(of: string, side: Side, as: Place["as"], far: number): Place | undefined {
    if (nowhere(of, as) !== axisOf[side]) return { of, side, ...(as ? { as } : {}) };
    const runs = alongAxis[axisOf[side]].replace(" and ", " or ");
    return notes.tell(far, as === "side" ? `${of}'s side goes round it, and does not face the ${side}.` : as ? `${of}'s axis runs ${alongAxis[axisOf[side]]}, so it is nowhere in particular ${runs}.` : `${of} is endless, so it has no ${side}.`);
  }

  /** "the body's left, right and front", "the hole's axis"; with no sides after it, the same sides as the other's. */
  function places(ws: string[], far: number): { of: string; sides: Side[]; as?: "axis" | "side"; line?: string } | undefined {
    const own = ws[0] === "its";
    const at = own ? 0 : ws.lastIndexOf("'s");
    if (at < 0) return notes.tell(far, `"${spoken(ws)}" does not say which side. Say "the ${ws.filter((w) => w !== "the").join(" ")}'s top", or another side.`);
    const of = single(own ? (names.its ?? notes.tell(far, `"its" has nothing to stand for here.`)) : part(ws.slice(0, at), far), far);
    if (!of) return undefined;
    const list = ws.slice(at + 1);
    const line = names.lines?.(of)?.find((l) => l.name === list.join(" "));
    if (line) return { of, sides: [], line: line.name };
    if (list.length === 1 && (list[0] === "axis" || list[0] === "side")) {
      const kind = names.kind?.(of);
      if (kind === "cylinder" || (kind === "spun" && list[0] === "axis")) return { of, sides: [], as: list[0] };
      return notes.tell(far + 1, list[0] === "axis" ? `${of} is ${aKind[kind as Kind] ?? "a box"}, so it has no axis. "it is centred on B" is said of anything.` : `"${spoken(ws)}" does not say which side.`);
    }
    const got: Side[] = [];
    for (let k = 0; k < list.length; k++) {
      const between = k % 2 === 1;
      const last = k === list.length - 2;
      if (between && last && list[k] === "," && list.every((w, i) => i % 2 || (sides as readonly string[]).includes(w)))
        return notes.tell(far + 1, `"${spoken(list)}" needs "and" before the last: "${listed(list.filter((_, i) => i % 2 === 0))}".`);
      if (between ? list[k] !== (last ? "and" : ",") : !(sides as readonly string[]).includes(list[k]!))
        return notes.tell(far + 1, unknown(of, list));
      if (!between) got.push(list[k] as Side);
    }
    if (list.length && list.length % 2 === 0) return notes.tell(far + 1, `"${spoken(list)}" is not a side or a list of them.`);
    const twice = got.find((s, k) => got.indexOf(s) !== k);
    if (twice) return notes.tell(far + 1, `${twice} is said twice.`);
    if (got.some((side) => !placed(of, side, undefined, far + 1))) return undefined;
    return { of, sides: got };
  }

  function unknown(of: string, list: string[]): string {
    const lines = names.lines?.(of)?.map((l) => l.name);
    return lines ? `"${spoken(list)}" is not a side of ${of}. Its lines are ${listed(lines)}, and it has ${listed([...sides])}, which are as far as it goes each way.${meant(spoken(list), lines)}`
      : `"${spoken(list)}" is not a side or a list of them. A box has ${listed([...sides])}.`;
  }

  /** A line of an outline, as a place. Only one that runs square to a direction is in one place that way. */
  function lined(of: string, line: string, far: number, toward?: Side): Place | undefined {
    const { square, is } = names.lines!(of)!.find((l) => l.name === line)!;
    if (!square) return notes.tell(far, `${of}'s ${line} ${is}, so it is not in one place in any direction.`);
    return { of, line, side: toward && axisOf[toward] === square ? toward : sides.findLast((side) => axisOf[side] === square)! };
  }

  /** With `toward`, it can be an axis, which is then meant in that direction. */
  function one(ws: string[], far: number, toward?: Side): Place | undefined {
    const p = places(ws, far);
    if (!p) return undefined;
    if (p.line) return lined(p.of, p.line, far + 1, toward);
    if (p.as === "axis" && toward) return placed(p.of, toward, p.as, far + 1);
    if (p.sides.length === 1) return { of: p.of, side: p.sides[0]! };
    return notes.tell(far + 1, `"${spoken(ws)}" should be one side.`);
  }

  function term(ws: string[], far: number): Term | undefined {
    const amount = readAmount(ws);
    if (amount) return { is: "number", amount };
    const name = (ws[0] === "the" ? ws.slice(1) : ws).join(" ");
    if (names.size(name)) return { is: "size", name };
    if (name === "mass") return { is: "mass" };
    const whole = /^overall (width|depth|height)$/.exec(name);
    if (whole) return { is: "overall", which: ({ width: "wide", depth: "deep", height: "high" } as const)[whole[1] as "width"] };
    const measure = (["volume", "surface"] as const).find((m) => ws.at(-1) === m && ws.at(-2) === "'s");
    if (measure) {
      const of = part(ws.slice(0, -2), far + 1);
      if (of && names.endless?.(of)) return notes.tell(far + 1, `${of} is endless, so it has no ${measure}.`);
      return of ? { is: measure, of } : undefined;
    }
    if (/^-?\d/.test(ws[0] ?? "")) return notes.tell(far, `"${spoken(ws)}" is not an amount. The units are ${unitWords.join(", ")}.`);
    return notes.tell(far, `there is no size called "${name}".${meant(name, names.all?.sizes ?? [])}`);
  }

  function touches(a: string[], b: string[]): Sentence | undefined {
    const [p, q] = [one(a, 1), one(b, 2)];
    if (!p || !q) return undefined;
    const line = [p, q].find((x) => x.line);
    if (line) return notes.tell(5, `${sayPlace(line)} is a line of an outline, and this version does not work out which way that faces. Say "is level with".`);
    const [inA, inB] = [names.hollow?.(p.of), names.hollow?.(q.of)];
    if (inA && inB) return notes.tell(5, `both are cut away, so there is nothing there to touch. Say "is level with".`);
    if (inA || inB) {
      const [hole, other] = inA ? [p, q] : [q, p];
      if (p.side !== q.side) return notes.tell(5, `${hole.of} is cut away, so what stands in it touches its ${hole.side} with a ${hole.side}, and not with a ${other.side}.`);
    } else if (axisOf[p.side] !== axisOf[q.side] || p.side === q.side)
      return notes.tell(5, `a ${p.side} cannot touch a ${q.side} from outside. Sides that touch face each other, as a top and a bottom do.`);
    return { form: "touches", a: p, b: q };
  }

  function touchesMiddle(a: string[], b: string[]): Sentence | undefined {
    const [p, q] = [part(a, 1), one(b, 2)];
    if (!p || !q) return undefined;
    const kind = names.kind?.(p);
    if (q.line) return notes.tell(5, `${sayPlace(q)} is a line of an outline, and this version does not say where its middle is.`);
    if (kind !== "ball") return notes.tell(5, `${p} is ${kind === "made" ? "made from several shapes" : aKind[kind ?? "box"]}, so more than one of its places could be there. Say which side touches, and what it is centred on.`);
    return { form: "touches middle", a: p, b: q };
  }

  function levelWith(a: string[], b: string[]): Sentence | undefined {
    const [p, q] = [places(a, 1), places(b, 2)];
    if (!p || !q) return undefined;
    if (p.line || q.line) {
      const [x, y] = [one(a, 3), one(b, 4)];
      if (!x || !y) return undefined;
      return axisOf[x.side] === axisOf[y.side] ? { form: "level", pairs: [[x, y]] } : notes.tell(5, `${sayPlace(x)} and ${sayPlace(y)} do not lie the same way, so they cannot be level.`);
    }
    if (p.as === "axis" && q.as === "axis") return notes.tell(5, `two axes can be level in more than one direction. Say which, as in "${p.of} is centred on ${q.of}, ${alongAxis[(["z", "x", "y"] as const).find((x) => x !== names.along!(p.of) && x !== names.along!(q.of))!]}".`);
    if (p.as === "axis" || q.as === "axis") {
      const [axis, other] = p.as === "axis" ? [p, q] : [q, p];
      if (other.sides.length !== 1) return notes.tell(4, `"${spoken(axis === p ? b : a)}" should be one side.`);
      const [x, y] = [placed(axis.of, other.sides[0]!, "axis", 5), { of: other.of, side: other.sides[0]! }];
      return x && { form: "level", pairs: [axis === p ? [x, y] : [y, x]] };
    }
    if (!p.sides.length || q.as) return notes.tell(3, `"${spoken(p.sides.length ? b : a)}" does not say which side.`);
    if (!q.sides.length && p.sides.some((side) => !placed(q.of, side, undefined, 4))) return undefined;
    const others = q.sides.length ? q.sides : p.sides;
    if (others.length !== p.sides.length || (q.sides.length > 1 && others.some((s, k) => s !== p.sides[k])))
      return notes.tell(4, `it is not clear which side goes with which. Say them one at a time.`);
    const across = p.sides.findIndex((s, k) => axisOf[s] !== axisOf[others[k]!]);
    if (across >= 0) return notes.tell(5, `a ${p.sides[across]} and a ${others[across]} do not lie the same way, so they cannot be level.`);
    return { form: "level", pairs: p.sides.map((side, k) => [{ of: p.of, side }, { of: q.of, side: others[k]! }]) };
  }

  function apart(a: string[], how: Compare, by: string[], direction: Direction, b: string[]): Sentence | undefined {
    const amount = term(by, 1);
    const ends = facing(a, direction, b);
    return amount && ends ? { form: "apart", ...ends, how, by: amount, direction } : undefined;
  }

  function beyond(a: string[], direction: Direction, b: string[]): Sentence | undefined {
    const ends = facing(a, direction, b);
    return ends && { form: "beyond", ...ends, direction };
  }

  /** Two places that one can be in a direction from the other. */
  function facing(a: string[], direction: Direction, b: string[]): { a: Place; b: Place } | undefined {
    const [p, q] = [one(a, 2, toward(direction)), one(b, 3, toward(direction))];
    if (!p || !q) return undefined;
    const axis = axisOf[toward(direction)];
    const off = [p, q].find((x) => axisOf[x.side] !== axis);
    if (off) return notes.tell(6, `"${direction}" is said of places that lie ${alongAxis[axis]}, and ${off.line ? sayPlace(off) : `a ${off.side}`} does not.`);
    return { a: p, b: q };
  }

  function away(a: string[], how: Compare, by: string[], b: string[]): Sentence | undefined {
    const amount = term(by, 1);
    const cut = [a, b].find((ws) => ws.includes("'s") || ws[0] === "its");
    if (cut) return part(cut.slice(0, cut.indexOf("'s")), 1) || cut[0] === "its" ? notes.tell(4, `a distance with no direction is said of whole parts, and "${spoken(cut)}" is a place. Say "A is 5 mm from B", or a direction, as in "5 mm above".`) : undefined;
    const [p, q] = [part(a, 2), part(b, 3)];
    return amount && p && q ? { form: "away", a: p, how, by: amount, b: q } : undefined;
  }

  function long(a: string[], how: Compare, by: string[], which: Measure | "long"): Sentence | undefined {
    const amount = term(by, 1);
    const every = spoken(a) === "every part";
    const of = every ? undefined : part(a, 2);
    return amount && (every || of) ? { form: "long", ...(of ? { of } : {}), how, by: amount, which } : undefined;
  }

  function inset(a: string[], how: Compare, by: string[], which: "inside" | "outside", b: string[]): Sentence | undefined {
    const amount = term(by, 1);
    const q = places(b, 3);
    if (!amount || !q) return undefined;
    if (q.line) return notes.tell(4, `a line has no ${which}. Say in which direction, as in "${spoken(by)} above ${spoken(b)}".`);
    if (!q.sides.length) return notes.tell(4, `"${spoken(b)}" does not say which side.`);
    if (a.includes("'s") || a[0] === "its") {
      const several = places(a, 2);
      if (several?.as) { // its axis, or its round side, against each of these
        const { of, as } = several;
        const from = q.sides.map((side) => placed(of, side, as, 5));
        return from.some((p) => !p) ? undefined : { form: "inset", how, by: amount, which, pairs: q.sides.map((side, k) => [from[k]!, { of: q.of, side }]) };
      }
      if (several && several.sides.length > 1) {
        if (several.sides.length !== q.sides.length || several.sides.some((s, k) => s !== q.sides[k])) return notes.tell(5, `it is not clear which side goes with which. Say them one at a time.`);
        return { form: "inset", how, by: amount, which, pairs: several.sides.map((side) => [{ of: several.of, side }, { of: q.of, side }]) };
      }
      const p = one(a, 2);
      if (!p) return undefined;
      if (q.sides.length > 1 || axisOf[p.side] !== axisOf[q.sides[0]!]) return notes.tell(5, `a ${p.side} cannot be ${which} ${listed(q.sides.map((s) => "a " + s))}.`);
      return { form: "inset", how, by: amount, which, pairs: [[p, { of: q.of, side: q.sides[0]! }]] };
    }
    const whole = single(part(a, 2), 2);
    if (!whole || q.sides.some((side) => !placed(whole, side, undefined, 5))) return undefined;
    return { form: "inset", how, by: amount, which, pairs: q.sides.map((side) => [{ of: whole, side }, { of: q.of, side }]) };
  }

  function centredOn(a: string[], rest: string[]): Sentence | undefined {
    const comma = rest.indexOf(",");
    const thing = (ws: string[], far: number): { of: string; as?: "axis" | "side" } | undefined => {
      if (!ws.includes("'s") && ws[0] !== "its") { const of = single(part(ws, far), far); return of ? { of } : undefined; }
      const p = places(ws, far);
      return p && (p.as === "axis" ? { of: p.of, as: p.as } : notes.tell(far + 1, `"${spoken(ws)}" is ${p.line ? "a line" : "a side"}, and what is centred is a whole thing, or an axis.`));
    };
    const [a1, b1] = [thing(a, 1), thing(comma < 0 ? rest : rest.slice(0, comma), 2)];
    if (!a1 || !b1) return undefined;
    const [p, q] = [a1.of, b1.of];
    const said = comma < 0 ? "" : rest.slice(comma + 1).join(" ");
    const axes = said ? said.split(/ , | and (?!down)/).map((s) => (Object.keys(alongAxis) as Axis[]).find((x) => alongAxis[x] === s.trim())) : (["x", "y", "z"] as Axis[]).filter((x) => x !== nowhere(p, a1.as) && x !== nowhere(q, b1.as));
    if (axes.includes(undefined)) return notes.tell(4, `"${said}" is not a direction. Say ${listed(Object.values(alongAxis).map((d) => `"${d}"`)).replace(" and ", " or ")}.`);
    const lost = [a1, b1].find((t) => axes.includes(nowhere(t.of, t.as)));
    if (lost) return notes.tell(5, `${lost.of}${lost.as ? "'s axis runs" : " is endless"} ${alongAxis[nowhere(lost.of, lost.as)!]}, so it has no middle that way.`);
    return { form: "centred", a: p, b: q, axes: axes as Axis[] };
  }

  function meets(a: string[], b: string[]): Sentence | undefined {
    const [p, q] = [one(a, 1), one(b, 2)];
    if (!p || !q) return undefined;
    if (axisOf[p.side] === axisOf[q.side]) return notes.tell(5, `a ${p.side} and a ${q.side} do not meet in an edge.`);
    return { form: "meets", a: p, b: q };
  }

  function compare(a: string[], after: string[]): Sentence | undefined {
    const how = (["is at least", "is at most", "is more than", "is less than", "is"] as Compare[]).find((h) =>
      h.split(" ").every((w, k) => after[k] === w));
    if (!how || (a.includes("'s") && a.at(-1) !== "volume" && a.at(-1) !== "surface") || a[0] === "its" || a[0] === "it") return undefined; // said of places, so not of amounts
    const p = term(a, 0);
    const q = p && term(after.slice(how.split(" ").length), 1);
    return p && q ? { form: "compare", a: p, how, b: q } : undefined;
  }
}

/** The parts and cuts that a sentence speaks of by name. */
export function spokenOf(s: Sentence): string[] {
  const of = (): string[] => {
    switch (s.form) {
      case "level": case "inset": return s.pairs.flat().map((p) => p.of);
      case "touches": case "apart": case "beyond": case "meets": return [s.a.of, s.b.of];
      case "touches middle": return [s.a, s.b.of];
      case "away": case "centred": return [s.a, s.b];
      case "long": return s.of ? [s.of] : [];
      case "compare": return [s.a, s.b].flatMap((t) => (t.is === "volume" || t.is === "surface" ? [t.of] : []));
      case "no overlap": case "no float": return [];
    }
  };
  return [...new Set(of())];
}

const key = (s: Sentence): string => tell(s);
export const sayPlace = (p: Place): string => `${p.of}'s ${p.line ?? p.as ?? p.side}`;
export const sayTerm = (t: Term): string =>
  t.is === "size" ? t.name : t.is === "mass" ? "mass" : t.is === "overall" ? `overall ${{ wide: "width", deep: "depth", high: "height" }[t.which]}` : t.is === "volume" || t.is === "surface" ? `${t.of}'s ${t.is}` : say(t.amount.value, t.amount.unit);

/** A sentence in full, with nothing left to infer. */
export function tell(s: Sentence): string {
  switch (s.form) {
    case "level": return s.pairs.map(([a, b]) => `${sayPlace(a)} is level with ${sayPlace(b)}`).join("; ");
    case "touches": return `${sayPlace(s.a)} touches ${sayPlace(s.b)}`;
    case "touches middle": return `${s.a} touches the middle of ${sayPlace(s.b)}`;
    case "apart": return `${sayPlace(s.a)} ${s.how} (${sayTerm(s.by)}) ${s.direction} ${sayPlace(s.b)}`;
    case "beyond": return `${sayPlace(s.a)} is ${s.direction} ${sayPlace(s.b)}`;
    case "away": return `${s.a} ${s.how} (${sayTerm(s.by)}) from ${s.b}`;
    case "long": return `${s.of ?? "every part"} ${s.how} (${sayTerm(s.by)}) ${s.which}`;
    case "inset": return s.pairs.map(([a, b]) => `${sayPlace(a)} ${s.how} (${sayTerm(s.by)}) ${s.which} ${sayPlace(b)}`).join("; ");
    case "centred": return `${s.a} is centred on ${s.b}, ${s.axes.map((x) => alongAxis[x]).join(", ")}`;
    case "compare": return `${sayTerm(s.a)} ${s.how} ${sayTerm(s.b)}`;
    case "meets": return `${sayPlace(s.a)} meets ${sayPlace(s.b)}`;
    case "no overlap": return "no parts overlap";
    case "no float": return "no parts float";
  }
}
