// From a definition and some changed sizes to a model whose parts are all there and
// whose sentences are all read. Nothing is worked out yet.

import type { Fraction } from "./fraction.ts";
import { meant, type Problem, told } from "./outline.ts";
import { type Allowance, type Change, type Definition, type Hinge, type Left, type Material, type Pattern, type Refusal, type Said, type ShapeLine, type SizeLine, type Toward, type Way, wholeNumber } from "./read.ts";
import { aKind, alongAxis, type Axis, axisOf, type Kind as ShapeKind, listed, type Names, type Place, readSentence, type Sentence, type Side, sides, spokenOf, type Term } from "./sentence.ts";
import { type Amount, isA, type Kind, readAmount, say } from "./units.ts";

export interface Size extends SizeLine { changed: boolean }
export interface Shape { name: string; at: number; kind: ShapeKind; along?: Axis; endless?: boolean; dimensions: { by: Term; which: Way }[]; allowance?: Allowance; outline?: Outline }
/** One line of an outline. `off`: of an arc, which way it goes at its start or its end: a direction, or that of the line beside it there.
 *  `also`: the line at its other end that it is to go on into without a corner, which is a test. */
export interface Drawn { name: string; at: number; go: { toward: Toward; by?: Term }[]; arc?: { at: "start" | "end"; off: { toward: Toward } | { line: string }; also?: string } }
/** `starts`: how far from the axis it starts, if it is spun, or that it starts and ends on the axis. Any other ends where it starts. */
export interface Outline { lines: Drawn[]; starts?: Term | "axis" }
export type Step = { do: "start" | "add" | "keep" | "cut"; shape: Shape } | Rounding;
/** An edge, by the two sides that meet there. `round`: those of the two that are named with all their edges. */
export interface Named { a: Place; b: Place; round?: Side[] }
/** `said`: how the edges are called, if they are named as several. */
export interface Rounding { do: "round"; edges: Named[]; by: Term; at: number; said?: string }
export interface Part {
  name: string; at: number;
  /** It is one shape, which has its name, and what is done to that. Otherwise each shape has a name of its own. */
  plain: boolean;
  steps: Step[]; madeOf?: Material; joint?: Joint;
}
export const shapesOf = (p: Part): Shape[] => p.steps.flatMap((s) => (s.do === "round" ? [] : [s.shape]));
/** Is it made of something that only a full engine can make? */
export const beyondOwn = (kind: ShapeKind, steps: number): boolean => kind !== "box" && (kind !== "ball" || steps > 1);
export const curved = (p: Part): Step | undefined => p.steps.find((s) => s.do === "round" || beyondOwn(s.shape.kind, p.steps.length));
export interface Joint { to: string; at: number; hinge?: Hinge }
/** One hinge at an angle, or every angle of all those that are named. */
export interface Pose { called: string[]; angle?: Fraction }
export interface Rule { sentence: Sentence; text: string; at: number; because?: string; pose?: Pose; /** At every allowance. */ allowance?: true }
export interface Overall { wide: Term; deep: Term; high: Term; text: string; at: number; pose?: Pose }

export interface Model {
  name: string; at: number; about?: string; left: Left; leftSaid: boolean;
  sizes: Size[]; parts: Part[]; relations: Rule[]; mustHold: Rule[]; expect: (Rule | Overall)[]; refused: Refusal[];
  mayFloat: string[];
}

/** A pattern that makes this many is a slip more often than a wish. */
const most = 500;

export function build(models: Definition[], name: string, changes: Change[] = []): { model?: Model; problems: Problem[] } {
  const problems: Problem[] = [];
  const wrong = (text: string, ...at: number[]) => told(problems, text, at);
  const own = models.find((d) => d.name === name);
  if (!own) return { problems: [{ text: `There is no model called "${name}" in this file.`, at: [] }] };

  // a version takes everything from its base but what it is called, expects and refuses
  const chain = [own];
  while (chain[0]!.base) {
    const base = models.find((d) => d.name === chain[0]!.base);
    if (!base) return { problems: [{ text: `There is no model called "${chain[0]!.base}" in this file.`, at: [chain[0]!.at] }] };
    if (chain.includes(base)) return { problems: [{ text: `${own.name} is made from itself.`, at: chain.map((d) => d.at) }] };
    chain.unshift(base);
  }
  const root = chain[0]!;

  const sizes: Size[] = root.sizes.map((s) => ({ ...s, changed: false }));
  for (const c of [...chain.slice(1).flatMap((d) => d.changes), ...changes]) {
    const s = sizes.find((x) => x.name === c.size);
    if (!s) wrong(`${root.name} has no size called "${c.size}". Its sizes are ${sizes.map((x) => x.name).join(", ")}.`, c.at);
    else if (!s.given) wrong(`"${c.size}" is worked out from the rest, so it cannot be given a value.`, s.at, c.at);
    else if (s.given.kind !== c.to.kind) wrong(`"${c.size}" is ${isA[s.given.kind]}, and is given ${isA[c.to.kind]}.`, s.at, c.at);
    else if (c.to.kind === "length" && c.to.value.sign() <= 0) wrong(`"${c.size}" has to be more than nothing.`, c.at);
    else if (s.range && (c.to.value.compare(s.range[0].value) < 0 || c.to.value.compare(s.range[1].value) > 0)) wrong(`"${c.size}" can be from ${s.range.map((r) => say(r.value, r.unit)).join(" to ")}, and is given ${say(c.to.value, c.to.unit)}.`, s.at, c.at);
    else Object.assign(s, { given: c.to, changed: true, at: c.at || s.at });
  }
  const size = (n: string): Size | undefined => sizes.find((s) => s.name === n);
  const count = (n: string): Amount | undefined => size(n)?.given;

  /** What the patterns around a line are at: "n" is 3, or "side" is "left". */
  type Slots = Record<string, number | string>;
  /** What a pattern goes through; a sentence or part without one is taken once. */
  function each(p: Pattern | undefined, outer: Slots = {}): Slots[] {
    if (!p) return [outer];
    if (p.slot in outer) return wrong(`"${p.slot}" already goes through the parts here. Use another letter.`, p.at), [];
    if (p.words) return p.words.map((word) => ({ ...outer, [p.slot]: word }));
    const [from, to] = [p.from, p.to].map((t) => wholeNumber(t, valueIn(outer))) as [number | string, number | string];
    for (const x of [from, to]) if (typeof x === "string") wrong(size(p.to) && !size(p.to)!.given ? `"${p.to}" is worked out, and a pattern needs a count that is given.` : x, p.at);
    if (typeof from === "string" || typeof to === "string") return [];
    if (to - from >= most) return wrong(`This would make ${to - from + 1} of them. This version stops at ${most}.`, p.at), [];
    return Array.from({ length: Math.max(0, to - from + 1) }, (_, k) => ({ ...outer, [p.slot]: from + k }));
  }
  function valueIn(slots: Slots): (name: string) => Amount | undefined {
    return (name) => (typeof slots[name] === "number" ? readAmount([String(slots[name])]) : count(name));
  }
  /** "shelf {n - 1}" with n at 3 is "shelf 2". */
  function filled(text: string, slots: Slots, at: number): string {
    return text.replace(/\{([^}]*)\}/g, (all, inside: string) => {
      const word = slots[inside.trim()];
      if (typeof word === "string") return word;
      const v = wholeNumber(inside, valueIn(slots));
      if (typeof v === "number") return String(v);
      wrong(`In "${all}", ${v}`, at);
      return "?";
    });
  }

  const parts: Part[] = [];
  const none = new Map<string, string>(); // a pattern that makes nothing, which is fine until one of them is needed
  const unmade: string[] = []; // parts that could not be made, for a reason already told
  const madeBy = new Map<string, string[]>(); // "shelf" is a pattern, and makes "shelf 1" to "shelf 5"
  const raw: { said: Said; its: string; slots: Slots }[] = [];
  const edges: { edge: string; by: string; at: number; part: Part; place: number }[] = [];
  const shapes = (): Shape[] => parts.flatMap(shapesOf);
  /** Each has a name, and a part that is one shape has that of the shape. */
  const named = (): { name: string; at: number }[] => [...parts.filter((p) => !p.plain), ...shapes()];
  const does = (n: string) => parts.flatMap((p) => p.steps).find((s) => s.do !== "round" && s.shape.name === n)?.do;
  const names: Names = {
    part: (n) => (named().some((p) => p.name === n) ? n : n.startsWith("last ") ? madeBy.get(n.slice(5))?.at(-1) : undefined),
    size: (n) => size(n) !== undefined,
    kind: (n) => shapes().find((p) => p.name === n)?.kind ?? "made",
    along: (n) => shapes().find((p) => p.name === n)?.along,
    endless: (n) => !!shapes().find((p) => p.name === n)?.endless,
    madeFrom: (n) => parts.filter((p) => p.name === n).flatMap(shapesOf).map((s) => s.name),
    hollow: (n) => does(n) === "cut",
    lines: (n) => { const s = shapes().find((p) => p.name === n); return s?.outline?.lines.map((l) => ({ name: l.name, ...square(s, l) })); },
    all: { get parts() { return named().map((p) => p.name); }, sizes: sizes.map((s) => s.name) },
  };
  /** What a line makes, once for each number or word of its pattern. */
  function make(l: { name: string; at: number; pattern?: Pattern }, what: "part" | "cut" | "shape", outer: Slots, use: (name: string, slots: Slots) => void): void {
    const before = problems.length;
    const through = each(l.pattern, outer);
    const bare = l.name.replace(/\s*\{[^}]*\}/, "");
    if (problems.length > before) unmade.push(bare);
    else if (!through.length && l.pattern && !l.pattern.words) none.set(bare, `from ${wholeNumber(l.pattern.from, valueIn(outer))} to ${wholeNumber(l.pattern.to, valueIn(outer))}`);
    for (const slots of through) {
      const made = filled(l.name, slots, l.at);
      const same = named().find((x) => x.name === made);
      if (same) { unmade.push(made); wrong(same.at === l.at ? `Every ${what} this makes is called "${made}". Put the ${typeof Object.values(slots).at(-1) === "string" ? "word" : "number"} in its name, as in "${l.name} {${Object.keys(slots).at(-1)}}".` : `There are two ${what === "part" ? "parts" : "shapes"} called "${made}".`, ...new Set([same.at, l.at])); continue; }
      if (size(made)) wrong(`"${made}" is the name of a size and of a ${what === "part" ? "part" : "shape"}.`, size(made)!.at, l.at);
      use(made, slots);
      if (l.pattern) madeBy.set(bare, [...(madeBy.get(bare) ?? []), made]);
    }
  }
  function shaped(l: ShapeLine, name: string, slots: Slots): Shape {
    const dimensions = l.dimensions.flatMap(({ by, which }) => {
      const t = length(filled(by, slots, l.at), l.at);
      return t ? [{ by: t, which }] : [];
    });
    for (const said of l.relations) raw.push({ said, its: name, slots });
    const { kind, along, endless, allowance } = l;
    const outline = l.outline && drawn(l, name, slots);
    return { name, at: l.at, kind, dimensions, ...(along ? { along } : {}), ...(endless ? { endless } : {}), ...(allowance ? { allowance } : {}), ...(outline ? { outline } : {}) };
  }
  /** Each line of an outline goes in directions that are there, and an arc is beside what it is tangent to. */
  function drawn(l: ShapeLine, name: string, slots: Slots): Outline | undefined {
    const { lines, starts } = l.outline!;
    const no = (text: string, ...at: number[]): undefined => void wrong(text, ...at);
    if (!lines.length) return no(`${name} is an outline, and has no lines. They stand beneath it, as in "wall: straight, 20 mm up".`, l.at);
    if (l.kind === "spun" && !starts) return no(`How far from the axis the outline of ${name} starts is not said. Say "starts on the axis", or "starts 20 mm from the axis", before its lines.`, l.at);
    const ends = starts && !starts.by; // on the axis, and not where it starts
    if (!ends && lines.length < 3 && !(lines.length === 2 && lines.some((x) => x.arc))) return no(`The outline of ${name} has ${lines.length > 1 ? "two straight lines" : "one line"}, which is too few to go round anything.`, l.at);
    const across = l.kind === "spun" ? ["out", "in", ...sides.filter((d) => axisOf[d] === l.along)] as Toward[] : sides.filter((d) => axisOf[d] !== l.along);
    const axis = (t: Toward) => (t === "out" || t === "in" ? "r" : axisOf[t]);
    const made: Drawn[] = [];
    for (const [i, x] of lines.entries()) {
      const not = [...x.go.map((g) => g.toward), x.starting, x.ending].find((t) => t && !across.includes(t));
      if (not) return no(`${name} is ${l.kind === "spun" ? `spun round an axis that runs ${alongAxis[l.along!]}` : `pushed ${l.along === "z" ? "up" : alongAxis[l.along!]}`}, so its lines go ${listed(across.map(sayToward))}. ${x.name} goes ${sayToward(not)}.`, l.at, x.at);
      if (x.go.length > 1 && axis(x.go[0]!.toward) === axis(x.go[1]!.toward)) return no(`${x.name} cannot go both ${x.go.map((g) => sayToward(g.toward)).join(" and ")}.`, x.at);
      const go = x.go.map(({ toward, by }) => {
        const t = by === undefined ? undefined : length(filled(by, slots, x.at), x.at);
        return { toward, ...(t ? { by: t } : {}) };
      });
      const [before, after] = [i || !ends ? lines.at(i - 1) : undefined, i < lines.length - 1 || !ends ? lines[(i + 1) % lines.length] : undefined];
      const strange = x.smooth.find((n) => n !== before?.name && n !== after?.name);
      if (strange) return no(`${x.name} can only be tangent to a line beside it${[before, after].some((n) => n) ? `, which ${before && after ? "are" : "is"} ${listed([before, after].flatMap((n) => (n ? [n.name] : [])))}` : ""}, and not to ${strange}.`, x.at);
      if (x.smooth.length + (x.starting ? 1 : 0) + (x.ending ? 1 : 0) > 1 && !(x.smooth.length === 2 && !x.starting && !x.ending)) return no(`Where an arc ends and which way it goes at one end settle all of it. Of ${x.name}, two ways are said. Leave one out, or say "tangent to A and B", which tests the second.`, x.at);
      if (x.smooth.length === 2 && x.smooth[0] === x.smooth[1]) return no(`${x.smooth[0]} is said twice.`, x.at);
      if (x.smooth.length && before === after) return no(`${x.smooth[0]} is beside ${x.name} at both its ends. Say which way ${x.name} goes at one of them, as in "starting ${sayToward(x.go[0]!.toward)}".`, x.at);
      const way = (n: string) => ({ at: n === before?.name ? "start" : "end", off: { line: n } }) as const;
      made.push({ name: x.name, at: x.at, go, ...(!x.arc ? {} : { arc: x.starting ? { at: "start", off: { toward: x.starting } } : x.ending ? { at: "end", off: { toward: x.ending } } : { ...way(x.smooth[0]!), ...(x.smooth[1] ? { also: x.smooth[1] } : {}) } }) });
    }
    for (const x of made) { // one arc's way may hang on the next one's, and so on, but not on its own
      const on = [x];
      for (let y: Drawn | undefined = x; y?.arc && "line" in y.arc.off;) {
        const next: string = y.arc.off.line;
        y = made.find((z) => z.name === next);
        if (y === x) return no(`${listed(on.map((z) => z.name))} are tangent ${on.length > 2 ? "round in a circle" : "to each other"}, and nothing says which way any of them goes. Say it of one, as in "starting ${sayToward(x.go[0]!.toward)}".`, ...on.map((z) => z.at));
        if (!y || on.includes(y)) break;
        on.push(y);
      }
    }
    const first = starts?.by === undefined ? undefined : length(filled(starts.by, slots, starts.at), starts.at);
    return { lines: made, ...(ends ? { starts: "axis" } : first ? { starts: first } : {}) };
  }
  function part(l: (typeof root.parts)[number], name: string, slots: Slots): void {
    const madeOf = l.madeOf ?? root.madeOf;
    const p: Part = { name, at: l.at, plain: l.plain, steps: [], ...(madeOf ? { madeOf } : {}) };
    parts.push(p);
    for (const [i, s] of l.steps.entries()) {
      if (s.do === "round") for (const at of each(s.pattern, slots)) {
        const place = p.steps.length; // the edge is read when all the names are there
        p.steps.push({ do: "round" } as Step);
        edges.push({ edge: filled(s.edge, at, s.at), by: filled(s.by, at, s.at), at: s.at, part: p, place });
      } else if (l.plain && !i) p.steps.push({ do: s.do, shape: shaped(s.shape, name, slots) });
      else make(s.shape, s.do === "cut" ? "cut" : "shape", slots, (n, at) => p.steps.push({ do: s.do, shape: shaped(s.shape, n, at) }));
    }
    for (const said of l.relations) raw.push({ said, its: name, slots });
    if (l.joints.length > 1) wrong(`${p.name} is fixed or hinged more than once. What it moves with is said once.`, ...l.joints.map((j) => j.at));
    const j = l.joints[0];
    if (j) p.joint = { to: filled(j.to, slots, j.at), at: j.at, ...(j.hinge ? { hinge: { ...j.hinge, of: j.hinge.of === "its" ? p.name : filled(j.hinge.of, slots, j.at), called: filled(j.hinge.called, slots, j.at) } } : {}) };
  }
  for (const p of root.parts) make(p, "part", {}, (name, slots) => part(p, name, slots));
  for (const e of edges) rounding(e);
  if (!parts.length && !problems.length) wrong(`${root.name} has no parts.`, root.at);

  function length(text: string, at: number): Term | undefined {
    const amount = readAmount(text.split(/\s+/));
    const kind = amount?.kind ?? size(text)?.given?.kind ?? (size(text) ? "length" : undefined);
    if (!kind) return void wrong(/^-?\d/.test(text) ? `"${text}" is not an amount with a unit this version knows.` : `There is no size called "${text}".${meant(text, sizes.map((s) => s.name))}`, at);
    if (kind !== "length") return void (amount ? wrong(`"${text}" needs a unit. A number without one is a count.`, at) : wrong(noUnit(text), size(text)!.at, at));
    if (amount && amount.value.sign() <= 0) return void wrong(`A length here has to be more than nothing.`, at);
    return amount ? { is: "number", amount } : { is: "size", name: text };
  }

  /** Which edges a rounding is of: "the edge where the foot's top meets the upright's front", "the lid's top front edge", "the lid's top front and top left
   *  edges", all of those round a side, "the lid's top edges", or all twelve, "the lid's edges" (G23). */
  function rounding({ edge, by, at, part: p, place: now }: (typeof edges)[number]): void {
    const r = length(by, at);
    const got = edgesOf(edge.replace(/’/g, "'"));
    if (typeof got === "string") return wrong(got, at);
    const found: Named[] = [];
    for (const { text, round } of got.pairs) {
      const read = readSentence(text, p.plain ? { ...names, its: p.name } : names);
      if ("problem" in read) return wrong(got.said ? read.problem.replace(`"${text}"`, `"${edge}"`) : read.problem, at);
      const s = read.sentence;
      if (s.form !== "meets") return wrong(`"${edge}" does not say which edge. It is written "the edge where the foot's top meets the upright's front".`, at);
      for (const place of [s.a, s.b]) {
        const made = p.steps.findIndex((x) => x.do !== "round" && x.shape.name === place.of);
        const step = p.steps[made];
        if (!step || step.do === "round") return wrong(`${place.of} is not one of the shapes that ${p.name} is made from.`, at);
        if (made > now) return wrong(`${place.of} comes after this, and steps are taken in the order written.`, at, step.shape.at);
        if (step.shape.kind !== "box") return wrong(`This version rounds the edges of a box, and ${place.of} is ${aKind[step.shape.kind]}.`, at);
      }
      found.push({ a: s.a, b: s.b, ...(round.length ? { round } : {}) });
    }
    if (r) p.steps[now] = { do: "round", edges: found, by: r, at, ...(got.said ? { said: `${found[0]!.a.of}'s ${got.said}` } : {}) };
  }
  /** Each edge as the two sides that meet there, or why this does not say which edges. `round`: those of its sides that are named with all their edges. */
  function edgesOf(edge: string): { pairs: { text: string; round: Side[] }[]; said?: string } | string {
    const long = /^the edge where (.+)$/.exec(edge)?.[1];
    if (long) return { pairs: [{ text: long, round: [] }] };
    const how = `It is written "the edge where the foot's top meets the upright's front", or "the lid's top front edge". Of several, "the lid's top edges" are all those round its top, and "the lid's edges" are all twelve.`;
    const m = /^(.*(?:'s|(?<=s)')|its)(?: (.+))? (edges?)$/.exec(edge);
    if (!m) return `"${edge}" does not say which edge${/edges$/.test(edge) ? "s" : ""}. ${how}`;
    const [, of, which = "", word] = m;
    const pair = (a: string, b: string, round: Side[] = []) => ({ text: `${of} ${a} meets ${of} ${b}`, round });
    const isSide = (w: string): w is Side => (sides as readonly string[]).includes(w);
    const items = which ? which.split(/, and |, | and /).map((t) => t.split(" ")) : [];
    const known = items.every((ws) => ws.length < 3 && ws.every(isSide));
    if (word === "edge") {
      if (items.length === 1 && items[0]!.length === 2) return { pairs: [pair(...(items[0] as [string, string]))] };
      if (known && items.length === 1) return `A ${which} has four edges. Write "${of} ${which} edges" for all four, or the other side as well for one of them, as in "${of} ${which} ${/top|bottom/.test(which) ? "front" : "top"} edge".`;
      const [one, other, ...more] = items.flat() as Side[];
      if (known && items.length === 2 && !more.length && axisOf[one!] !== axisOf[other!]) return `"${which} edge" can be read in two ways. Write "${of} ${one} ${other} edge" for the one where the two meet, or "${of} ${which} edges" for all those round both.`;
      if (known && items.length) return `"${which}" are more than one, so write "${of} ${which} edges".`;
      return `"${edge}" does not say which edge. ${how}`;
    }
    if (!known) return `"${edge}" does not say which edges. ${how}`;
    if (items.length > 1 && which !== listed(items.map((ws) => ws.join(" ")))) return `"${which}" is written "${listed(items.map((ws) => ws.join(" ")))}".`;
    const [ones, twos] = [items.filter((ws) => ws.length === 1).flat() as Side[], items.filter((ws) => ws.length === 2) as [Side, Side][]];
    if (ones.length && twos.length) return `"${which} edges" can be read in two ways: "${ones[0]}" can be all the edges round the ${ones[0]}, or go with a word beside it. Write each edge with both its sides, as in "${of} top front, top left and left front edges", or all those round a side in a step of their own.`;
    if (items.length === 1 && twos.length) return `"${which} edges" can be read in two ways. Write "${of} ${which} edge" for the one where the two meet, or "${of} ${twos[0]!.join(" and ")} edges" for all those round both.`;
    const same = (a: string[], b: string[]) => a.length === b.length && a.every((w) => b.includes(w));
    const twice = items.find((a, i) => items.slice(0, i).some((b) => same(a, b)));
    if (twice) return `"${twice.join(" ")}" is there twice.`;
    if (twos.length) return { pairs: twos.map(([a, b]) => pair(a, b)), said: `${which} edges` };
    const all = ones.length ? ones : [...sides];
    const across = (a: Side, b: Side) => axisOf[a] === axisOf[b];
    const pairs = sides.flatMap((a, i) => sides.slice(i + 1).filter((b) => !across(a, b) && (all.includes(a) || all.includes(b))).map((b) => pair(a, b, [a, b].filter((x) => all.includes(x)))));
    return { pairs, said: which ? `${which} edges` : "edges" };
  }

  function noUnit(name: string): string {
    return `"${name}" is given without a unit, so it is a count, and a length is needed.`;
  }

  function rules(said: Said, use: "relation" | "check", its?: string, outer: Slots = {}): Rule[] {
    let failed = false; // a pattern that cannot be read is told of once
    return each(said.pattern, outer).flatMap((slots) => everyOne(filled(said.text, slots, said.at), said.at)).flatMap((whole) => {
      if (failed || whole.includes("?")) return [];
      const { text, pose, allowance, no } = posed(whole);
      if (no !== undefined) return (failed = true), wrong(no, said.at), [];
      const got = readSentence(text, its ? { ...names, its } : names);
      const why = "problem" in got ? got.problem : misuse(got.sentence, use, pose, allowance);
      if (why !== undefined || "problem" in got) {
        failed = true;
        const known = unmade.some((u) => new RegExp(`\\b${u}\\b`).test(text)) && /there is no part/.test(why ?? "");
        const empty = /there is no part/.test(why ?? "") && [...none].find(([u]) => new RegExp(`\\b${u}\\b`).test(text));
        if (empty) wrong(`There is no "${empty[0]}", as its pattern goes ${empty[1]}, and this needs one.`, said.at);
        else if (!known) wrong(why!, said.at);
        return [];
      }
      return [{ sentence: got.sentence, text: tidy(whole, its), at: said.at, ...(pose ? { pose } : {}), ...(allowance ? { allowance } : {}), ...(said.because ? { because: said.because } : {}) }];
    });
  }

  /** "each bolt hole's side ..." is said of each that the pattern makes. */
  function everyOne(text: string, at: number): string[] {
    const said = text.match(/\beach /g)?.length ?? 0;
    if (!said) return [text];
    if (said > 1) return wrong(`This version reads "each" once in a sentence.`, at), [];
    const after = text.slice(text.search(/\beach /) + 5).replace(/’/g, "'");
    const known = [...new Set([...madeBy.keys(), ...none.keys(), ...unmade])].sort((a, b) => b.length - a.length);
    const bare = known.find((n) => after.startsWith(n) && !/^[\p{L}\p{N}-]/u.test(after.slice(n.length)));
    if (bare === undefined) return wrong(`"each" goes with the name that a pattern gives, as in "each shelf" where it makes "shelf {n}".${known.length ? ` Here there ${known.length > 1 ? "are" : "is"} ${listed(known.map((n) => `"${n}"`))}.` : ""}`, at), [];
    return (madeBy.get(bare) ?? []).map((n) => text.replace(new RegExp(`\\beach ${bare}`), n));
  }

  /** Takes "at lid angle 90°" or "at every lid angle" off the start or the end of a sentence. After "every" there can be several. */
  function posed(text: string): { text: string; pose?: Pose; allowance?: true; no?: string } {
    const hinges = parts.flatMap((p) => p.joint?.hinge ?? []);
    const has = (n: string) => hinges.some((h) => h.called === n);
    const list = (t: string) => t.split(/,? and |, /);
    let [every, what, rest] = ["", "", ""];
    const before = /^at (every )?(.+?), (.+)$/.exec(text);
    if (before) {
      [every, what, rest] = [before[1] ?? "", before[2]!, before[3]!];
      // "at every lean, bend and tilt, ...": the names go on for as long as they are names
      const ws = `${what}, ${rest}`.split(", ");
      if (every) for (let n = ws.length - 1; n > 0; n--) if (list(ws.slice(0, n).join(", ")).every(has)) { [what, rest] = [ws.slice(0, n).join(", "), ws.slice(n).join(", ")]; break; }
    } else {
      const after = /^(.+), at (every )?(.+)$/.exec(text);
      if (!after) return { text };
      [rest, every, what] = [after[1]!, after[2] ?? "", after[3]!];
    }
    const no = (no: string) => ({ text, no });
    if (/\ballowances?\b/.test(what) && !list(what).every(has)) {
      if (!every || what !== "allowance") return no(list(what).length > 1 ? `This version tests allowances with every hinge at 0°, and one kind of "every" at a time.` : `This is written "at every allowance".`);
      return shapes().some((s) => s.allowance) ? { text: rest, allowance: true } : no(`"at every allowance" needs one, and nothing here has a line such as "allowance: 0 to +0.2 mm across".`);
    }
    if (!hinges.length) return no(`"at ${every}${what}" needs a hinge whose angle is called that, and nothing here is hinged.`);
    const names = list(what);
    const angled = names.map((n) => /^(.+?) (\S+(?:°| degrees))$/.exec(n));
    if (names.length > 1 && angled.some((a) => a)) return no(`This version tests one hinge at an angle that is given, as in "at ${hinges[0]!.called} 90°", or every angle of several, as in "at every ${listed(hinges.slice(0, 2).map((h) => h.called))}".`);
    if (names.length > 1 && !every) return no(`This does not say at which angles. Say "at every ${listed(names)}".`);
    const again = names.find((n) => n.startsWith("every "));
    if (again) return no(`"every" is said once, for all of them: "at every ${listed(names.map((n) => n.replace(/^every /, "")))}".`);
    const [, called, written] = angled[0] ?? [undefined, names[0]!];
    const strange = [called!, ...names.slice(1)].find((n) => !has(n));
    if (strange) return no(`There is no hinge angle called "${strange}".${meant(strange, hinges.map((h) => h.called)) || ` There is ${hinges.map((h) => h.called).join(", ")}.`}`);
    const twice = names.find((n, i) => names.indexOf(n) !== i);
    if (twice) return no(`${twice} is said twice.`);
    if (names.length > 1 && !what.includes(" and ")) return no(`"${what}" needs "and" before the last: "at every ${listed(names)}".`);
    if (every) return written ? no(`Say "at every ${called}" or "at ${called} ${written}", and not both.`) : { text: rest, pose: { called: names } };
    const angle = written && readAmount(written.split(" "));
    if (!angle) return no(`This does not say at which angle. Say "at ${called} 90°", or "at every ${called}".`);
    const hinge = hinges.find((h) => h.called === called)!;
    if (angle.value.compare(hinge.from) < 0 || angle.value.compare(hinge.to) > 0) return no(`${called} goes from ${say(hinge.from, "°")} to ${say(hinge.to, "°")}, so it is never ${say(angle.value, "°")}.`);
    return { text: rest, pose: { called: [called!], angle: angle.value } };
  }

  /** What is a sentence and still makes no sense where it stands. */
  function misuse(s: Sentence, use: "relation" | "check", pose?: Pose, allowance?: true): string | undefined {
    if (s.form === "meets") return `Where two sides meet is said of an edge, as in "round the edge where A's top meets B's front: 4 mm".`;
    if (allowance && use === "relation") return `Relations say where things are at the sizes as written. Put this under "must hold:" to have it tested at every allowance.`;
    if (allowance && s.form !== "inset" && s.form !== "apart" && s.form !== "beyond")
      return `At every allowance, this version tests how far places are apart in a direction, as in "A's top is at least 5 mm above B's top" and "A's side is at least 5 mm inside B's left".`;
    if (pose && use === "relation") return `Relations say where things are with every hinge at 0°. Put this under "must hold:" to have it tested at an angle.`;
    if (pose && s.form !== "no overlap" && s.form !== "away" && !(s.form === "compare" && [s.a, s.b].some((t) => t.is === "overall")))
      return `At an angle, this version tests "no parts overlap", "A is at least 5 mm from B", and the overall size. Sides turn with their parts, so to compare them needs more.`;
    const kindOf = (t: Term): Kind =>
      t.is === "mass" || t.is === "volume" ? t.is : t.is === "surface" ? "area" : t.is === "overall" ? "length" : t.is === "number" ? t.amount.kind : (size(t.name)?.given?.kind ?? "length");
    const open = (how: string) => `A relation settles something, and "${how}" leaves it open. Put this under "must hold:" to have it tested.`;
    if (use === "relation" && "how" in s && s.how !== "is") return open(s.how.slice(3));
    if (use === "relation" && s.form === "beyond") return open(s.direction);
    if (use === "relation" && s.form === "away") return `This version does not work out a place from a distance with no direction.`;
    if (use === "relation" && s.form === "long") return `How ${s.which === "long" ? "big" : s.which} a part is, is said on its own line, as in "part lid: a box, 9 mm high".`;
    const some = use === "check" && s.form === "away" ? [s.a, s.b].find((n) => !names.hollow!(n) && !parts.some((p) => p.name === n)) : undefined;
    if (some) return `This version measures how far parts are apart, and ${some} is one of the shapes that ${parts.find((p) => shapesOf(p).some((x) => x.name === some))!.name} is made from. Say it of that.`;
    if (use === "check" && s.form === "away" && [s.a, s.b].some((n) => names.hollow!(n))) return `This version measures how far parts are apart, and ${[s.a, s.b].find((n) => names.hollow!(n))} is cut away.`;
    if (use === "relation" && s.form === "no float") return `"no parts float" does not say where anything is. Put it under "must hold:" to have it tested.`;
    if (s.form === "compare") {
      const [a, b] = [kindOf(s.a), kindOf(s.b)];
      if (a !== b) return `This compares ${isA[a]} with ${isA[b]}.${[a, b].includes("count") ? " A number without a unit is a count." : ""}`;
      const measured = [s.a, s.b].find((t) => t.is === "mass" || t.is === "volume" || t.is === "surface" || t.is === "overall");
      if (use === "relation" && measured) return `This version does not work a size out from ${measured.is === "overall" ? "how big the whole is" : isA[kindOf(measured)]}.`;
      if (use === "relation" && a === "count") return `A count is given under "sizes:", not by a relation.`;
    }
    if ("by" in s && s.by.is === "size" && kindOf(s.by) === "count") return noUnit(s.by.name);
    if ("by" in s && kindOf(s.by) !== "length") return `A length is needed here, and this is ${isA[kindOf(s.by)]}.`;
    if (s.form === "no overlap" && use === "relation") return `"no parts overlap" does not say where anything is. It is looked at for every model, so it can be left out.`;
    return undefined;
  }

  const relations = [
    ...raw.flatMap((r) => rules(r.said, "relation", r.its, r.slots)),
    ...root.relations.flatMap((r) => rules(r, "relation")),
  ];
  const mustHold = chain.flatMap((d) => d.mustHold).flatMap((r) => rules(r, "check"));
  const expect = own.expect.flatMap((r): (Rule | Overall)[] => {
    const { text, pose, allowance, no } = /overall:/.test(r.text) ? posed(r.text) : { text: r.text };
    if (allowance) return wrong(`This version tells the overall size at the sizes as written, and not at every allowance.`, r.at), [];
    if (no) return wrong(no, r.at), [];
    const o = /^overall:\s*(.+) wide, (.+) deep, (.+) high$/.exec(text);
    if (!o) return /^overall:/.test(text) ? (wrong(`The overall size is written "overall: 800 mm wide, 286 mm deep, 1800 mm high".`, r.at), []) : rules(r, "check");
    const [wide, deep, high] = o.slice(1).map((x) => length(x, r.at));
    return wide && deep && high ? [{ wide, deep, high, text: r.text, at: r.at, ...(pose ? { pose } : {}) }] : [];
  });

  joints();
  const mayFloat = root.mayFloat.flatMap(({ name, at }) => {
    const pattern = /^each (.+)$/.exec(name);
    const found = pattern ? parts.filter((p) => madeBy.get(pattern[1]!)?.includes(p.name) || new RegExp(`^${pattern[1]} \\d+$`).test(p.name)).map((p) => p.name) : parts.filter((p) => p.name === names.part(name)).map((p) => p.name);
    if (!found.length && !none.has(pattern?.[1] ?? "") && !problems.length) wrong(`There is no part called "${pattern?.[1] ?? name}".${meant(pattern?.[1] ?? name, parts.map((p) => p.name))}`, at);
    return found;
  });

  /** Each joint goes to a part, round no circle, and what stands against a moving part says what it goes with. */
  function joints(): void {
    const called = new Map<string, number>();
    const to = (n: string) => parts.find((p) => p.name === n)?.joint;
    for (const p of parts) {
      if (!p.joint) continue;
      for (const n of new Set([p.joint.to, ...(p.joint.hinge ? [p.joint.hinge.of] : [])]))
        if (!(n === p.joint.to ? parts : named()).some((x) => x.name === n) && !unmade.includes(n)) return wrong(`There is no part called "${n}".${meant(n, parts.map((x) => x.name))}`, p.joint.at);
      const h = p.joint.hinge;
      if (h && !p.plain) return wrong(`${p.name} is made from several shapes, and this version turns only a part that is one shape by its own line.`, p.joint.at);
      if (h && parts.some((x) => x.name === h.of && !x.plain)) return wrong(`${h.of} is made from several shapes. Say whose ${h.edge.join(" ")} edge it is: ${listed(names.madeFrom!(h.of) ?? [])}.`, p.joint.at);
      const no = h && parts.find(curved);
      if (no) return wrong(`This version turns only what is made of boxes, and whole balls, and looks for overlap only with those. ${no.name} is ${no.steps.some((s) => s.do === "round") ? "rounded" : shapesOf(no).some((s) => s.outline) ? "made from an outline" : "partly round"}.`, p.joint.at, no.at);
      if (h && (size(h.called) || called.has(h.called))) return wrong(`"${h.called}" is the name of ${size(h.called) ? "a size and of a hinge's angle" : "two hinges' angles"}.`, size(h.called)?.at ?? called.get(h.called)!, p.joint.at);
      if (h) called.set(h.called, p.joint.at);
    }
    const before = (n: string): string[] => {
      const all = [n];
      for (let j = to(n); j && !all.includes(j.to); j = to(j.to)) all.push(j.to);
      return all;
    };
    const circle = parts.find((p) => p.joint && before(p.joint.to).includes(p.name));
    if (circle) return wrong(`${before(circle.name).join(", ")}: each goes with the next, and the last with the first. One of them has to stay where it is.`, ...before(circle.name).map((n) => to(n)!.at));
    const owner = (n: string) => parts.find((p) => p.name === n || shapesOf(p).some((c) => c.name === n))!.name;
    for (const r of relations) {
      const of = [...new Set(spokenOf(r.sentence).map(owner))];
      const moves = of.find((n) => before(n).some((b) => to(b)?.hinge));
      const still = moves && of.find((n) => !to(n) && !before(moves).includes(n));
      if (still) wrong(`${still} is placed against ${moves}, which moves. Say beneath ${still} what it goes with: "fixed to ${/\d$/.test(moves!) ? "" : "the "}${moves}", or "fixed to" something that stays.`, r.at);
    }
  }

  if (problems.length) return { problems };
  return {
    problems,
    model: {
      name: own.name, at: own.at, left: root.left, leftSaid: root.leftSaid, sizes, parts, relations, mustHold, expect, mayFloat,
      refused: own.refused, ...(own.about ?? root.about ? { about: own.about ?? root.about! } : {}),
    },
  };
}

/** The one direction that a line of an outline has a place in, and if there is none, what it does instead. */
function square(s: Shape, { go, arc }: Drawn): { square: Axis } | { is: string } {
  if (arc) return { is: "is an arc" };
  if (go.length > 1) return { is: "slopes" };
  const t = go[0]!.toward;
  if (s.kind === "spun") return t === "out" || t === "in" ? { square: s.along! } : { is: "goes round the axis" };
  return { square: (["x", "y", "z"] as const).find((x) => x !== s.along && x !== axisOf[t as Side])! };
}
export const sayToward = (t: Toward): string => (t === "top" ? "up" : t === "bottom" ? "down" : t === "out" || t === "in" ? t : `to the ${t}`);

/** "its top touches ..." with the name in place of "its", for messages. */
const tidy = (text: string, its?: string): string =>
  its ? text.replace(/^its\b/, `${its}'s`).replace(/^it\b/, its).replace(/\bits\b/g, `${its}'s`) : text;
