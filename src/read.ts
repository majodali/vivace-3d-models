// From lines to definitions: what a file says, before any size has a value.

import { Fraction } from "./fraction.ts";
import { outline, type Line, type Problem } from "./outline.ts";
import { reserved, sides } from "./sentence.ts";
import { type Amount, isA, readAmount } from "./units.ts";

export interface Pattern { slot: string; from: string; to: string; at: number }
/** `range`: what the size may be changed to, both ends included. */
export interface SizeLine { name: string; at: number; given?: Amount; range?: [Amount, Amount] }
/** A sentence not yet read: its names depend on what the patterns make. */
export interface Said { text: string; at: number; pattern?: Pattern; because?: string }
export interface Material { name: string; density: Amount; at: number }
export interface Dimension { by: string; which: "wide" | "deep" | "high" }
export interface PartLine {
  name: string; at: number; pattern?: Pattern; dimensions: Dimension[]; madeOf?: Material; relations: Said[];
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
    if (/, for (every|each|\w+ in) /.test(text)) wrong(`This version reads only patterns of the form "for n from 1 to 5".`, l);
    return { text };
  }

  function part(d: Definition, l: Line): void {
    const m = /^part (.+?):\s*(.+)$/.exec(l.text);
    if (!m) return wrong(`A part is written "part NAME: a box, ...".`, l);
    const { text: name, pattern: p } = pattern(m[1]!, l);
    if (!goodName(name, l, "part")) return;
    const [shape, ...rest] = m[2]!.split(/\s*,\s*/);
    if (shape !== "a box") return wrong(`"${shape}" is not a shape this version can make. It makes a box.`, l);
    const dimensions: Dimension[] = [];
    for (const r of rest) {
      const [, by, which] = /^(.+) (wide|deep|high)$/.exec(r) ?? [];
      if (!by) wrong(`"${r}" does not say how wide, deep or high the box is, as "18 mm wide" does.`, l);
      else if (dimensions.some((x) => x.which === which)) wrong(`How ${which} "${name}" is, is said twice.`, l);
      else dimensions.push({ by, which: which as "wide" });
    }
    const made: PartLine = { name, at: l.at, dimensions, relations: [], ...(p ? { pattern: p } : {}) };
    for (const u of l.under) {
      const of = /^made of:\s*(.*)$/.exec(u.text);
      const no = /^(cut|add|start with|keep within|round|fixed to|hinged to|looks|allowance)\b/.exec(u.text);
      if (of) { nothingUnder(u); const m = material(of[1]!, u); if (m) made.madeOf = m; }
      else if (no) wrong(`This version does not read "${no[1]}" yet.`, u);
      else made.relations.push(said(u, false));
    }
    d.parts.push(made);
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
