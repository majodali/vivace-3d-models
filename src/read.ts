// From lines to definitions: what a file says, before any size has a value.

import { Fraction } from "./fraction.ts";
import { outline, type Line, type Problem } from "./outline.ts";
import { type Axis, alongAxis, axisOf, type Kind, reserved, type Side, sides } from "./sentence.ts";
import { type Amount, isA, readAmount } from "./units.ts";

/** "for n from 1 to 5", or "for side in left, right". */
export type Pattern = { slot: string; at: number } & ({ from: string; to: string; words?: undefined } | { words: string[] });
/** `range`: what the size may be changed to, both ends included. */
export interface SizeLine { name: string; at: number; given?: Amount; range?: [Amount, Amount] }
/** A sentence not yet read: its names depend on what the patterns make. */
export interface Said { text: string; at: number; pattern?: Pattern; because?: string }
export interface Material { name: string; density: Amount; at: number }
export type Way = "wide" | "deep" | "high" | "across" | "long";
export interface Dimension { by: string; which: Way }
/** How far a made thing may be from its size: so much more, or less than 0 for less. */
export interface Allowance { from: Fraction; to: Fraction; which: Way; at: number }
export interface ShapeLine {
  name: string; at: number; pattern?: Pattern; kind: Kind; dimensions: Dimension[]; relations: Said[];
  /** Which way a cylinder's axis runs, or what an outline is spun round or pushed along. And whether it has no ends. */
  along?: Axis; endless?: boolean;
  allowance?: Allowance;
  outline?: OutlineLines;
}
/** Of something spun round an axis, out is away from that, and in is toward it. */
export type Toward = Side | "out" | "in";
/** One line of an outline: how far it goes, in one direction or two, and of an arc which way it goes at its start or its end. `smooth`: the lines
 *  beside it that it goes on from, or into, without a corner. */
export interface DrawnLine {
  name: string; at: number; arc: boolean; go: { toward: Toward; by?: string }[];
  starting?: Toward; ending?: Toward; smooth: string[];
}
/** `starts`: how far from the axis, of an outline that is spun. */
export interface OutlineLines { lines: DrawnLine[]; starts?: { at: number; by?: string } }
/** What is done to make a part, in the order written. */
export type StepLine = { do: "start" | "add" | "keep" | "cut"; shape: ShapeLine } | { do: "round"; edge: string; by: string; at: number; pattern?: Pattern };
export interface PartLine {
  name: string; at: number; pattern?: Pattern; madeOf?: Material; joints: JointLine[]; relations: Said[];
  /** "part lid: a box": it starts with a shape that has its name. Otherwise its shapes have names of their own. */
  plain: boolean;
  steps: StepLine[];
  /** What it begins with is wrong, and that has been told. */
  spoiled?: true;
}
/** Fixed to another part, or hinged to it. */
export interface JointLine { to: string; at: number; hinge?: Hinge }
export interface Hinge {
  /** Whose edge it turns about: "its", or a part's name. */
  of: string; edge: [Side, Side];
  /** Which of its sides moves, and toward which side of the space, as the angle grows. `way` is that as written. */
  place: Side; moving: Side; way: string;
  called: string; from: Fraction; to: Fraction;
}
export interface Change { size: string; to: Amount; at: number }
export interface Refusal { changes: Change[]; because?: string; at: number }
export type Left = "as you face it" | "its own";

export interface Definition {
  name: string;
  at: number;
  about?: string;
  /** Whose left and right (docs/model.md, 4.1), and whether the model says. */
  left: Left;
  leftSaid: boolean;
  /** The model this is a version of. */
  base?: string;
  changes: Change[];
  sizes: SizeLine[];
  madeOf?: Material;
  parts: PartLine[];
  relations: Said[];
  mustHold: Said[];
  expect: Said[];
  refused: Refusal[];
  /** Parts that need not be linked to the rest, by name or as "each tread". */
  mayFloat: { name: string; at: number }[];
}

export interface File { models: Definition[]; problems: Problem[] }

export function read(source: string): File {
  const { lines, problems } = outline(source);
  const models: Definition[] = [];
  const wrong = (text: string, ...at: (number | Line)[]) =>
    void problems.push({ text, at: at.map((l) => (typeof l === "number" ? l : l.at)) });
  const nothingUnder = (l: Line) => l.under.forEach((u) => wrong(`Nothing can stand under "${l.text}".`, u));

  for (const l of lines) {
    const m = /^model ([^:]+?)(?:: an? (.+))?$/.exec(l.text);
    if (m) {
      const same = models.find((d) => d.name === m[1]);
      if (same) wrong(`There are two models called "${m[1]}".`, same.at, l);
      models.push(definition(m[1]!, m[2], l));
    } else if (/^(transformation|table) /.test(l.text)) wrong(`This version does not read transformations or tables yet.`, l);
    else wrong(`"${l.text}" is not the start of a model. A model starts with "model NAME".`, l);
  }
  if (!lines.length && !problems.length) wrong("The file has no model in it.", 1);
  return { models, problems };

  function definition(name: string, base: string | undefined, head: Line): Definition {
    const d: Definition = {
      name, at: head.at, left: "as you face it", leftSaid: false, changes: [], sizes: [], parts: [],
      relations: [], mustHold: [], expect: [], refused: [], mayFloat: [], ...(base ? { base } : {}),
    };
    const seen = new Map<string, Line>();
    for (const l of head.under) {
      const [, word = l.text, rest = ""] = /^([^:]+?):\s*(.*)$/.exec(l.text) ?? [];
      const once = () => {
        const before = seen.get(word);
        if (before) wrong(`"${word}:" is said twice.`, before, l);
        seen.set(word, l);
      };
      const inVersion = base && ["sizes", "made of", "relations", "left and right", "may float"].includes(word);
      if (inVersion) wrong(`A version of ${base} changes its sizes, with "with SIZE: VALUE", and nothing else in this version.`, l);
      else if (word === "about") (once(), nothingUnder(l), (d.about = rest));
      else if (word === "left and right") {
        once(); nothingUnder(l); d.leftSaid = true;
        if (rest === "its own" || rest === "as you face it") d.left = rest;
        else if (rest === "on the map") wrong(`"on the map" is defined, and this version does not read it yet.`, l);
        else wrong(`"${rest}" is not a standard viewpoint. They are "as you face it", "its own" and "on the map".`, l);
      } else if (word === "sizes") (once(), l.under.forEach((s) => size(d, s)));
      else if (word === "made of") (once(), nothingUnder(l), (d.madeOf = material(rest, l)));
      else if (/^part /.test(word) || /^part /.test(l.text)) {
        if (base) wrong(`A version of ${base} cannot add a part in this version.`, l);
        else part(d, l);
      } else if (word === "relations") (once(), (d.relations = l.under.map((r) => said(r, false))));
      else if (word === "must hold") (once(), (d.mustHold = l.under.map((r) => said(r, true))));
      else if (word === "may float") (once(), nothingUnder(l), (d.mayFloat = rest.split(/\s*,\s*|\s+and\s+/).map((n) => ({ name: n.replace(/^the /, ""), at: l.at }))));
      else if (word === "expect") (once(), (d.expect = l.under.map((r) => said(r, false))));
      else if (word === "refused") (once(), (d.refused = refusals(l)));
      else if (/^with /.test(word)) {
        const c = change(l);
        nothingUnder(l);
        if (!base) wrong(`"with" changes a size of another model, and ${name} is not made from one.`, l);
        else if (c) d.changes.push(c);
      } else if (/^(zone|point|line|lines|surface|volume|model|light|viewpoint|pose|may overlap|to be decided)\b/.test(word))
        wrong(`This version does not read "${word.split(" ")[0] === "may" || word.startsWith("to be") ? word : word.split(" ")[0]}" yet.`, l);
      else wrong(`"${l.text}" is not something a model can say in this version. It reads about, left and right, sizes, made of, part, relations, may float, must hold, expect and refused.`, l);
    }
    return d;
  }

  function goodName(name: string, l: Line, what: string): boolean {
    const bad = name.split(" ").find((w) => reserved.has(w));
    if (bad) wrong(`"${name}" cannot be the name of a ${what}, because "${bad}" is a word that sentences are made with.`, l);
    else if (name.split(" ").every((w) => (sides as readonly string[]).includes(w))) wrong(`"${name}" cannot be the name of a ${what}, because it is what a side is called.`, l);
    else if (!/^[\p{L}][\p{L}\p{N}{} +-]*$/u.test(name)) wrong(`"${name}" cannot be a name. A name is words, and starts with a letter.`, l);
    else return true;
    return false;
  }

  function size(d: Definition, l: Line): void {
    nothingUnder(l);
    const m = /^([^:]+):\s*(.+)$/.exec(l.text);
    if (!m) return wrong(`A size is written "NAME: AMOUNT", or "NAME: worked out".`, l);
    const [, name, value] = m as unknown as [string, string, string];
    const same = d.sizes.find((s) => s.name === name);
    if (same) return wrong(`The size "${name}" is given twice.`, same.at, l);
    if (!goodNameOfSize(name, l)) return;
    if (value === "worked out") return void d.sizes.push({ name, at: l.at });
    if (/^worked out\b/.test(value)) return wrong(`A size that is worked out has no range here. Say what it may be under "must hold:", as in "${name} is at least 250 mm".`, l);
    const [, one, from, to] = /^(.+?), from (.+) to (.+)$/.exec(value) ?? [undefined, value];
    const given = readAmount(one!.split(/\s+/));
    if (!given) return wrong(`"${one}" is not an amount, such as 18 mm, nor a count, such as 5.`, l);
    if (given.kind !== "length" && given.kind !== "count") return wrong(`"${one}" is ${isA[given.kind]}. A size is a length or a count.`, l);
    if (!from) return void d.sizes.push({ name, at: l.at, given });
    const last = readAmount(to!.split(/\s+/));
    const first = readAmount(from.includes(" ") || !last?.unit ? from.split(/\s+/) : [from, last.unit]); // "from 450 to 1100 mm"
    if (first?.kind !== given.kind || last?.kind !== given.kind) return wrong(`The range of ${name} should be from ${isA[given.kind]} to ${isA[given.kind]}, as in "${given.kind === "count" ? "5, from 2 to 8" : "740 mm, from 450 to 1100 mm"}".`, l);
    if (given.value.compare(first.value) < 0 || given.value.compare(last.value) > 0) return wrong(`${name} is ${one}, which is not from ${from} to ${to}.`, l);
    d.sizes.push({ name, at: l.at, given, range: [first, last] });
  }
  // sizes such as "plinth" and "seat width" are single names, and none has a slot
  function goodNameOfSize(name: string, l: Line): boolean {
    if (/[{}]/.test(name)) return wrong(`A size cannot be a pattern in this version.`, l), false;
    return goodName(name, l, "size");
  }

  function pattern(text: string, l: Line): { text: string; pattern?: Pattern } {
    const m = /^(.*?), for (\w+) from (.+?) to (.+)$/.exec(text);
    if (m) return { text: m[1]!, pattern: { slot: m[2]!, from: m[3]!, to: m[4]!, at: l.at } };
    const named = /^(.*?), for (\w+) in (.+)$/.exec(text);
    if (named) {
      const words = named[3]!.split(/\s*,\s*|\s+and\s+/);
      const bad = words.find((w) => !/^\p{L}[\p{L}\p{N}-]*$/u.test(w)) ?? words.find((w, i) => words.indexOf(w) !== i);
      if (bad !== undefined) wrong(`"for ${named[2]} in ${named[3]}" needs a list of different words, as in "for side in left, right".`, l);
      return { text: named[1]!, pattern: { slot: named[2]!, words, at: l.at } };
    }
    if (/, for (every|each) /.test(text)) wrong(`This version reads patterns of the form "for n from 1 to 5" and "for side in left, right".`, l);
    return { text };
  }

  function part(d: Definition, l: Line): void {
    const m = /^part (.+?):\s*(.*)$/.exec(l.text);
    if (!m) return wrong(`A part is written "part NAME: a box, ...", or "part NAME:" with "start with NAME: a box, ..." beneath.`, l);
    const plain = m[2] !== "";
    let p: PartLine;
    if (plain) {
      const made = shape(m[1]!, m[2]!, l, "part");
      if (!made) return;
      p = { name: made.name, at: l.at, joints: [], relations: [], plain, steps: [{ do: "start", shape: made }], ...(made.pattern ? { pattern: made.pattern } : {}) };
      if (made.endless) return wrong(`${made.name} would have no ends. Only what is cut away, or what a part is kept within, can be endless.`, l);
    } else {
      const { text: name, pattern: q } = pattern(m[1]!, l);
      if (!goodName(name, l, "part")) return;
      p = { name, at: l.at, joints: [], relations: [], plain, steps: [], ...(q ? { pattern: q } : {}) };
    }
    for (const u of l.under) {
      const of = /^made of:\s*(.*)$/.exec(u.text);
      const no = /^(looks|chamfer|bevel|blend|mirror|hollow out)\b/.exec(u.text);
      const first = plain && p.steps[0]?.do === "start" ? p.steps[0].shape : undefined;
      if (of) { nothingUnder(u); const m = material(of[1]!, u); if (m) p.madeOf = m; }
      else if (first && (/^[^:]+: (straight|an arc)\b|^starts\b/.test(u.text) || (first.outline && !no && !/^(start with|add|keep within|cut|round|fixed|hinged|allowance|relations)\b/.test(u.text))) && drawn(first, u)) continue;
      else if (/^(start with|add|keep within|cut)\b/.test(u.text)) step(p, u);
      else if (/^round\b/.test(u.text)) rounding(p, u);
      else if (/^(fixed|hinged) to\b/.test(u.text)) joint(p, u);
      else if (/^allowance\b/.test(u.text) && p.steps[0]?.do === "start" && plain) allowance(p.steps[0].shape, u);
      else if (u.text === "relations:") wrong(`Relations stand right beneath a part, without "relations:" over them.`, u);
      else if (no) wrong(`This version does not read "${no[1]}" yet.`, u);
      else p.relations.push(said(u, false));
    }
    if (p.spoiled) return;
    if (!plain && !p.steps.length) return wrong(`Nothing says what ${p.name} is. Write "part ${p.name}: a box, ...", or "start with NAME: a box, ..." beneath it.`, l);
    d.parts.push(p);
  }

  /** "a box, 18 mm wide", "a ball, 16 mm across" or "a cylinder, 8 mm across, 20 mm high, standing". */
  function shape(head: string, text: string, l: Line, what: string): ShapeLine | undefined {
    const { text: name, pattern: p } = pattern(head, l);
    if (!goodName(name, l, what)) return undefined;
    const [first, ...rest] = text.split(/\s*,\s*/);
    const drawn = /^an outline (?:(spun) round|pushed (left to right|front to back|up))$/.exec(first!);
    const kind = drawn ? (drawn[1] ? "spun" : "pushed") : (["box", "ball", "cylinder"] as const).find((k) => first === `a ${k}`);
    if (!kind && /^an outline\b/.test(first!)) return void wrong(`"${first}" does not say what is done with it. It is "an outline spun round", or "an outline pushed left to right", "pushed front to back" or "pushed up".`, l);
    if (!kind) return void wrong(`"${first}" is not a shape this version can make. It makes a box, a ball, a cylinder, and an outline that is pushed or spun round.`, l);
    const s: ShapeLine = { name, at: l.at, kind, dimensions: [], relations: [], ...(p ? { pattern: p } : {}), ...(drawn ? { outline: { lines: [] } } : {}) };
    if (drawn?.[2]) s.along = drawn[2] === "up" ? "z" : (Object.keys(alongAxis) as Axis[]).find((x) => alongAxis[x] === drawn[2])!;
    const round = kind === "cylinder" || kind === "spun"; // about an axis
    for (const r of rest) {
      const way = /^standing$|^lying (front to back|left to right)$/.exec(r);
      if (kind === "pushed" && way) return void wrong(`"${name}" is pushed ${drawn![2]}, and that says which way it lies.`, l);
      if (round && way) {
        if (s.along) wrong(`Which way "${name}" lies is said twice.`, l);
        s.along = !way[1] ? "z" : way[1] === "front to back" ? "y" : "x";
        continue;
      }
      if (r === "endless") {
        if (kind !== "cylinder" && kind !== "pushed") return void wrong(`This version makes a cylinder endless, along its axis, or an outline that is pushed, and not ${first}.`, l);
        s.endless = true;
        continue;
      }
      const [, by, which] = ((round ? /^(.+) (across|long|high)$/ : kind === "ball" ? /^(.+) (across)$/ : /^(.+) (wide|deep|high)$/).exec(r) ?? []) as (string | undefined)[];
      if (!by) wrong(round ? `"${r}" does not say how big the ${kind === "spun" ? "outline" : kind} is or which way it lies, as "8 mm across", "20 mm high", "standing" and "lying front to back" do.`
        : kind === "ball" ? `"${r}" does not say how big the ball is, as "16 mm across" does.` : `"${r}" does not say how wide, deep or high the ${kind === "pushed" ? "outline" : kind} is, as "18 mm wide" does.`, l);
      else if (s.dimensions.some((x) => x.which === which || (which !== "across" && x.which !== "across" && round))) wrong(`How ${which} "${name}" is, is said twice.`, l);
      else s.dimensions.push({ by, which: which as Way });
    }
    if (kind === "pushed") {
      const long = s.endless && s.dimensions.find((x) => x.which === ({ x: "wide", y: "deep", z: "high" } as const)[s.along!]);
      return long ? void wrong(`"${name}" is endless, and is also ${long.by} ${long.which}.`, l) : s;
    }
    if (!round) return s;
    const length = s.dimensions.find((x) => x.which !== "across");
    if (!s.along) return void wrong(`Which way the ${kind === "spun" ? "outline" : kind} "${name}" lies is not said. Say "standing", "lying front to back" or "lying left to right".`, l);
    if (s.endless && length) return void wrong(`"${name}" is endless, and is also ${length.by} ${length.which}.`, l);
    if (length?.which === "high" && s.along !== "z") return void wrong(`"${name}" lies, so how high it is, is how far it is across. Say "${length.by} long" of the way that it lies.`, l);
    return s;
  }

  /** "wall: straight, 20 mm up", "heel: an arc, 12 mm out and 12 mm up, tangent to foot" or "starts on the axis", beneath an outline. Is it such a line? */
  function drawn(s: ShapeLine, l: Line): boolean {
    const m = /^([^:]+): (straight|an arc)\b(?:, (.*))?(.*)$/.exec(l.text);
    const starts = /^starts\b(.*)$/.exec(l.text);
    const [, head, other] = /^([^:]+): (.*)$/.exec(l.text) ?? [];
    if (!m && !starts && !(s.outline && head)) return false;
    nothingUnder(l);
    const no = (text: string, ...at: (number | Line)[]) => (wrong(text, ...at, l), true);
    if (!s.outline) return no(`${s.name} is not an outline, so it has no lines of its own.`);
    if (starts) {
      if (s.kind !== "spun") return no(`${s.name} is pushed, so its outline starts where its relations put it. What an outline that is spun says is how far from the axis it starts.`);
      const [, by] = /^ (.+) from the axis$/.exec(starts[1]!) ?? [];
      if (!by && starts[1] !== " on the axis") return no(`This is written "starts on the axis", or "starts 20 mm from the axis".`);
      if (s.outline.starts) return no(`Where the outline of ${s.name} starts is said twice.`, s.outline.starts.at);
      if (s.outline.lines.length) return no(`Where the outline starts comes before its lines.`);
      return (s.outline.starts = { at: l.at, ...(by ? { by } : {}) }), true;
    }
    if (!m || m[4]) return no(`"${other}" is not a line that this version draws. It draws "wall: straight, 20 mm up" and "heel: an arc, 12 mm out and 12 mm up, tangent to wall".`);
    const [name, arc, rest = ""] = [m[1]!, m[2] !== "straight", m[3]];
    if (/^(start|end|middle|axis|side|edges?)$/.test(name)) return no(`"${name}" cannot be the name of a line, because it is what a place is called.`);
    if (!goodName(name, l, "line")) return true;
    const same = s.outline.lines.find((x) => x.name === name);
    if (same) return no(`The outline of ${s.name} has two lines called "${name}".`, same.at);
    const way = "out|in|up|down|to the (?:left|right|front|back)";
    const toward = (t: string): Toward => (({ up: "top", down: "bottom" }) as Record<string, Side>)[t] ?? (t.replace("to the ", "") as Toward);
    const [first = "", ...more] = rest.split(", ");
    const go = new RegExp(`^(?:(\\S.*?) )??(${way})(?: and (?:(\\S.*?) )??(${way}))?$`).exec(first);
    if (!go) return no(first ? `"${first}" does not say where ${name} goes, as "20 mm up", "to the right" and "12 mm out and 12 mm up" do.` : `Where ${name} goes is not said. It is said as "20 mm up", "to the right" or "12 mm out and 12 mm up".`);
    // an amount that stands before both can be meant for both. One that stands before the second only cannot
    if (go[4] && go[1] && !go[3]) return no(`"${first}" can be read in two ways: ${go[1]} can be how far it goes ${go[2]}, or how long it is. Say how far it goes each way, or "${go[4]} and ${go[1]} ${go[2]}" if how far it goes ${go[4]} is to be worked out.`);
    const line: DrawnLine = { name, at: l.at, arc, smooth: [], go: [{ toward: toward(go[2]!), ...(go[1] ? { by: go[1] } : {}) }, ...(go[4] ? [{ toward: toward(go[4]), ...(go[3] ? { by: go[3] } : {}) }] : [])] };
    for (const r of more) {
      const tangent = /^tangent to (?:the )?(.+?)(?: and (?:the )?(.+))?$/.exec(r);
      const sets = new RegExp(`^(starting|ending) (${way})$`).exec(r);
      if (!arc) return no(tangent ? `${name} is straight, so it has no need to be tangent. Say of the arc beside it that it is tangent to ${name}.` : `"${r}" is not something this version can read of a straight line.`);
      if (tangent && !line.smooth.length) line.smooth = [tangent[1]!, ...(tangent[2] ? [tangent[2]] : [])];
      else if (sets && !line[sets[1] as "starting"]) line[sets[1] as "starting"] = toward(sets[2]!);
      else return no(tangent || sets ? `"${r}" is said of ${name}, which has such a word already.` : `"${r}" is not something this version can read of an arc. An arc says where it ends, and which way it goes at one end: "tangent to" the line beside it, or "starting up" or "ending to the left".`);
    }
    if (arc && !line.smooth.length && !line.starting && !line.ending) return no(`Many arcs go that way, flat ones and deep ones. Say which way ${name} goes at one end: "tangent to" the line beside it, or "starting up" or "ending to the left".`);
    s.outline.lines.push(line);
    return true;
  }

  function step(p: PartLine, l: Line): void {
    const m = /^(start with|add|keep within|cut) (.+?):\s*(.+)$/.exec(l.text);
    const word = /^(start with|add|keep within|cut)/.exec(l.text)![1]!;
    if (!m) return wrong(`This is written "${word} NAME: a box, ...", with where it is beneath.`, l);
    const does = ({ "start with": "start", add: "add", "keep within": "keep", cut: "cut" } as const)[word as "add"] as "start" | "add" | "keep" | "cut";
    if ((does === "start" || does === "add") && p.plain) return wrong(`${p.name} is one shape by its own line, so "${p.name}'s top" is that shape's. To make it from several, write "part ${p.name}:" with nothing after it, and "start with NAME: a box, ..." beneath, so that each has a name.`, p.at, l);
    if (p.spoiled) return;
    if (!p.steps.length) p.spoiled = true; // until the first step has been read
    if ((does === "start") === !!p.steps.length) return wrong(does === "start" ? `${p.name} starts once. What comes after is "add", "keep within" or "cut".` : `${p.name} has nothing yet to ${word === "keep within" ? "keep" : word === "add" ? "add to" : "cut from"}. It begins with "start with NAME: a box, ...".`, l);
    const made = shape(m[2]!, m[3]!, l, "shape");
    if (!made) return;
    if (made.endless && (does === "start" || does === "add")) return wrong(`${p.name} would have no ends. Only what is cut away, or what a part is kept within, can be endless.`, l);
    if (does === "start" && made.pattern) return wrong(`${p.name} starts with one shape. The others are added.`, l);
    for (const u of l.under) if (/^allowance\b/.test(u.text)) allowance(made, u); else if (!drawn(made, u)) made.relations.push(said(u, false));
    delete p.spoiled;
    p.steps.push({ do: does, shape: made });
  }

  /** "round the edge where A's top meets B's front: 4 mm" */
  function rounding(p: PartLine, l: Line): void {
    const m = /^round (.+):\s*(.+)$/.exec(l.text);
    nothingUnder(l);
    if (!m) return wrong(`This is written "round the edge where the foot's top meets the upright's front: 4 mm", or "round the lid's top front edge: 4 mm".`, l);
    if (p.spoiled) return;
    if (!p.steps.length) return (p.spoiled = true), wrong(`${p.name} has nothing yet to round. It begins with "start with NAME: a box, ...".`, l);
    const { text: edge, pattern: q } = pattern(m[1]!, l);
    p.steps.push({ do: "round", edge, by: m[2]!, at: l.at, ...(q ? { pattern: q } : {}) });
  }

  /** "allowance: 0 to +0.2 mm across" */
  function allowance(s: ShapeLine, l: Line): void {
    nothingUnder(l);
    const m = /^allowance: ([+-]?[\d.]+(?: \S+)?) to ([+-]?[\d.]+(?: \S+)?) (wide|deep|high|across|long)$/.exec(l.text);
    const [first, last] = m ? [m[1]!, m[2]!].map((t) => readAmount(t.replace(/^\+/, "").split(" "))) : [];
    const unit = last?.unit || first?.unit;
    if (!m || !first || !last || !unit) return wrong(`An allowance is written "allowance: 0 to +0.2 mm across", or "allowance: -0.1 to +0.1 mm wide".`, l);
    const [from, to] = [first, last].map((a) => (a.unit ? a : readAmount([String(a.value.decimal(9).text), unit])!)) as [Amount, Amount];
    if (from.kind !== "length" || to.kind !== "length") return wrong(`An allowance is a length, and this is ${isA[from.kind !== "length" ? from.kind : to.kind]}.`, l);
    if (from.value.compare(to.value) >= 0) return wrong(`An allowance goes from the least to the most, as in "-0.1 to +0.1 mm wide".`, l);
    const which = m[3] as Way;
    if (s.outline) return wrong(`This version reads an allowance of a box, a ball and a cylinder, and ${s.name} is an outline.`, l);
    if (s.allowance) return wrong(`${s.name} has two allowances. This version reads one for each shape.`, s.allowance.at, l);
    if (!s.dimensions.some((d) => d.which === which)) return wrong(`The line of ${s.name} does not say how ${which} it is, so there is nothing that this allows more or less of.`, s.at, l);
    s.allowance = { from: from.value, to: to.value, which, at: l.at };
  }

  function joint(p: PartLine, l: Line): void {
    const fixed = /^fixed to (?:the )?(.+)$/.exec(l.text);
    if (fixed) return nothingUnder(l), void p.joints.push({ to: fixed[1]!, at: l.at });
    const m = /^hinged to (?:the )?(.+?): about (?:the )?(.+?) (\w+) (\w+) edge, its (\w+) moving (up|down|to the (?:left|right|front|back))$/.exec(l.text.replace(/’/g, "'"));
    const bare = /^(hinged .*) moving (left|right|front|back)$/.exec(l.text);
    if (bare) return wrong(`A side moves "to the ${bare[2]}": write "${bare[1]} moving to the ${bare[2]}".`, l);
    if (!m) return wrong(`A hinge is written "hinged to the body: about the body's top back edge, its front moving up", with "called lid angle, from 0° to 100°" beneath. The front can also be another side, and move "down", "to the left", "to the right", "to the front" or "to the back".`, l);
    const [, to, owner, one, other, place, way] = m as unknown as string[];
    const bad = [one!, other!, place!].find((s) => !(sides as readonly string[]).includes(s));
    if (bad) return wrong(`"${bad}" is not a side. A box has ${sides.slice(0, -1).join(", ")} and ${sides.at(-1)}.`, l);
    if (axisOf[one as Side] === axisOf[other as Side]) return wrong(`A ${one} and a ${other} do not meet in an edge.`, l);
    const of = owner === "its" ? "its" : /^(.+)(?:'s|(?<=s)')$/.exec(owner!)?.[1];
    if (!of) return wrong(`"${owner === "the" ? "the " : `${owner} `}${one} ${other} edge" does not say whose edge it is. Say "the ${owner === "the" ? to : owner}'s ${one} ${other} edge", or "its ${one} ${other} edge".`, l);
    const call = l.under.length === 1 ? /^called (.+), from (.+) to (.+)$/.exec(l.under[0]!.text) : null;
    if (!call) return wrong(`A hinge needs one line beneath it, with what its angle is called and how far it goes: "called lid angle, from 0° to 100°".`, l);
    nothingUnder(l.under[0]!);
    if (!goodName(call[1]!, l.under[0]!, "hinge")) return;
    if (call[1] === "allowance") return wrong(`"allowance" cannot be the name of a hinge, because "at every allowance" is said of what is made a little off its size.`, l.under[0]!);
    const [from, until] = [call[2]!, call[3]!].map((a) => readAmount(a.split(/\s+/)));
    if (from?.kind !== "angle" || until?.kind !== "angle") return wrong(`How far a hinge goes is written in degrees: "from 0° to 100°".`, l.under[0]!);
    if (from.value.sign() > 0 || until.value.sign() < 0 || from.value.compare(until.value) >= 0) return wrong(`The relations say where a part is at 0°, so a hinge goes from 0° or less to 0° or more.`, l.under[0]!);
    p.joints.push({ to: to!, at: l.at, hinge: { of, edge: [one as Side, other as Side], place: place as Side, moving: ({ up: "top", down: "bottom" } as Record<string, Side>)[way!] ?? (way!.slice(7) as Side), way: way!, called: call[1]!, from: from.value, to: until.value } });
  }

  function material(text: string, l: Line): Material | undefined {
    const m = /^(.+?),\s*(.+)$/.exec(text);
    const density = m && readAmount(m[2]!.split(/\s+/));
    if (m && density?.kind === "density") return { name: m[1]!, density, at: l.at };
    return void wrong(`A material is written with its density, as in "pine, 500 kg/m3".`, l);
  }

  function said(l: Line, reasons: boolean): Said {
    const { text, pattern: p } = pattern(l.text, l);
    const s: Said = { text, at: l.at, ...(p ? { pattern: p } : {}) };
    for (const u of l.under) {
      const b = /^because:\s*(.+)$/.exec(u.text);
      if (b && reasons) s.because = b[1]!;
      else wrong(`Nothing can stand under "${l.text}"${reasons ? ' but "because:"' : ""}.`, u);
    }
    return s;
  }

  function change(l: Line): Change | undefined {
    const m = /^with ([^:]+):\s*(.+)$/.exec(l.text);
    const to = m && readAmount(m[2]!.split(/\s+/));
    if (!m || !to) return void wrong(`A change is written "with SIZE: AMOUNT", as in "with height: 900 mm".`, l);
    return { size: m[1]!, to, at: l.at };
  }

  /** One version to be refused for each run of "with" lines that ends in a "because:". */
  function refusals(l: Line): Refusal[] {
    const all: Refusal[] = [];
    let now: Refusal | undefined;
    for (const u of l.under) {
      const c = change(u);
      if (!c) continue;
      now ??= { changes: [], at: u.at };
      now.changes.push(c);
      for (const b of u.under) {
        const why = /^because:\s*(.+)$/.exec(b.text);
        if (why) now.because = why[1]!;
        else wrong(`Nothing can stand under "${u.text}" but "because:".`, b);
      }
      if (now.because) (all.push(now), (now = undefined));
    }
    if (now) wrong(`A version to be refused needs a "because:", with the reason it should be refused for.`, now.at);
    return all;
  }
}

/** The value of "3", "n", "n - 1" or "shelves" where only a whole number will do. */
export function wholeNumber(text: string, value: (name: string) => Amount | undefined): number | string {
  const m = /^(.+?)(?:\s*([+-])\s*(\d+))?$/.exec(text.trim());
  const base = m && (readAmount([m[1]!]) ?? value(m[1]!));
  if (!base) return `"${text}" is not a number, and no size has that name.`;
  if (base.kind !== "count") return `"${m[1]}" is ${isA[base.kind]}, and a count is needed here.`;
  const n = m[2] ? (m[2] === "+" ? base.value.add(Fraction.of(+m[3]!)) : base.value.sub(Fraction.of(+m[3]!))) : base.value;
  if (!n.isWhole() || n.sign() < 0) return `"${text}" is ${n.decimal().text}, and a whole number is needed here.`;
  return Number(n.n);
}
