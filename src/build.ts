// From a definition and some changed sizes to a model whose parts are all there and
// whose sentences are all read. Nothing is worked out yet.

import { meant, type Problem, told } from "./outline.ts";
import { type Change, type Definition, type Dimension, type Left, type Material, type Pattern, type Refusal, type Said, type SizeLine, wholeNumber } from "./read.ts";
import { type Names, readSentence, type Sentence, type Term } from "./sentence.ts";
import { type Amount, isA, type Kind, readAmount, say } from "./units.ts";

export interface Size extends SizeLine { changed: boolean }
export interface Part { name: string; at: number; dimensions: { by: Term; which: Dimension["which"] }[]; madeOf?: Material }
export interface Rule { sentence: Sentence; text: string; at: number; because?: string }
export interface Overall { wide: Term; deep: Term; high: Term; text: string; at: number }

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

  /** What a pattern goes through; a sentence or part without one is taken once. */
  function each(p: Pattern | undefined): (number | undefined)[] {
    if (!p) return [undefined];
    const [from, to] = [wholeNumber(p.from, count), wholeNumber(p.to, count)];
    for (const x of [from, to]) if (typeof x === "string") wrong(size(p.to) && !size(p.to)!.given ? `"${p.to}" is worked out, and a pattern needs a count that is given.` : x, p.at);
    if (typeof from === "string" || typeof to === "string") return [];
    if (to - from >= most) return wrong(`This would make ${to - from + 1} of them. This version stops at ${most}.`, p.at), [];
    return Array.from({ length: Math.max(0, to - from + 1) }, (_, k) => from + k);
  }
  /** "shelf {n - 1}" with n at 3 is "shelf 2". */
  function filled(text: string, p: Pattern | undefined, n: number | undefined, at: number): string {
    return text.replace(/\{([^}]*)\}/g, (all, inside: string) => {
      const v = wholeNumber(inside, (name) => (name === p?.slot && n !== undefined ? readAmount([String(n)]) : count(name)));
      if (typeof v === "number") return String(v);
      wrong(`In "${all}", ${v}`, at);
      return "?";
    });
  }

  const parts: Part[] = [];
  const none = new Map<string, string>(); // a pattern that makes nothing, which is fine until one of them is needed
  const unmade: string[] = []; // parts that could not be made, for a reason already told
  const lastOf = new Map<string, string>(); // "shelf" is a pattern, and its last is "shelf 5"
  const raw: { said: Said; its?: string; n?: number; slot?: Pattern }[] = [];
  const names: Names = {
    part: (n) => (parts.some((p) => p.name === n) ? n : n.startsWith("last ") ? lastOf.get(n.slice(5)) : undefined),
    size: (n) => size(n) !== undefined,
    all: { get parts() { return parts.map((p) => p.name); }, sizes: sizes.map((s) => s.name) },
  };
  for (const p of root.parts) {
    const before = problems.length;
    const through = each(p.pattern);
    if (problems.length > before) unmade.push(p.name.replace(/\s*\{[^}]*\}/, ""));
    else if (!through.length) none.set(p.name.replace(/\s*\{[^}]*\}/, ""), `from ${wholeNumber(p.pattern!.from, count)} to ${wholeNumber(p.pattern!.to, count)}`);
    for (const n of through) {
      const made = filled(p.name, p.pattern, n, p.at);
      const same = parts.find((x) => x.name === made);
      if (same) { unmade.push(made); wrong(same.at === p.at ? `Every part this makes is called "${made}". Put the number in its name, as in "${p.name} {${p.pattern?.slot}}".` : `There are two parts called "${made}".`, ...new Set([same.at, p.at])); continue; }
      if (size(made)) wrong(`"${made}" is the name of a size and of a part.`, size(made)!.at, p.at);
      const madeOf = p.madeOf ?? root.madeOf;
      const dimensions = p.dimensions.flatMap(({ by, which }) => {
        const t = length(filled(by, p.pattern, n, p.at), p.at);
        return t ? [{ by: t, which }] : [];
      });
      parts.push({ name: made, at: p.at, dimensions, ...(madeOf ? { madeOf } : {}) });
      if (p.pattern) lastOf.set(p.name.replace(/\s*\{[^}]*\}/, ""), made);
      for (const r of p.relations) raw.push({ said: r, its: made, ...(n !== undefined ? { n, slot: p.pattern! } : {}) });
    }
  }
  if (!parts.length && !problems.length) wrong(`${root.name} has no parts.`, root.at);

  function length(text: string, at: number): Term | undefined {
    const amount = readAmount(text.split(/\s+/));
    const kind = amount?.kind ?? size(text)?.given?.kind ?? (size(text) ? "length" : undefined);
    if (!kind) return void wrong(/^-?\d/.test(text) ? `"${text}" is not an amount with a unit this version knows.` : `There is no size called "${text}".${meant(text, sizes.map((s) => s.name))}`, at);
    if (kind !== "length") return void (amount ? wrong(`"${text}" needs a unit. A number without one is a count.`, at) : wrong(noUnit(text), size(text)!.at, at));
    if (amount && amount.value.sign() <= 0) return void wrong(`A box has to be more than nothing wide, deep and high.`, at);
    return amount ? { is: "number", amount } : { is: "size", name: text };
  }

  function noUnit(name: string): string {
    return `"${name}" is given without a unit, so it is a count, and a length is needed.`;
  }

  function rules(said: Said, use: "relation" | "check", its?: string, outer?: Pattern, outerN?: number): Rule[] {
    let failed = false; // a pattern that cannot be read is told of once
    return each(said.pattern).flatMap((n) => {
      if (failed) return [];
      const inner = outer ? filled(said.text, outer, outerN, said.at) : said.text;
      const text = n === undefined && outer ? inner : filled(inner, said.pattern, n, said.at);
      if (text.includes("?")) return [];
      const got = readSentence(text, its ? { ...names, its } : names);
      const why = "problem" in got ? got.problem : misuse(got.sentence, use);
      if (why !== undefined || "problem" in got) {
        failed = true;
        const known = unmade.some((u) => new RegExp(`\\b${u}\\b`).test(text)) && /there is no part/.test(why ?? "");
        const empty = /there is no part/.test(why ?? "") && [...none].find(([u]) => new RegExp(`\\b${u}\\b`).test(text));
        if (empty) wrong(`There is no "${empty[0]}", as its pattern goes ${empty[1]}, and this needs one.`, said.at);
        else if (!known) wrong(why!, said.at);
        return [];
      }
      return [{ sentence: got.sentence, text: tidy(text, its), at: said.at, ...(said.because ? { because: said.because } : {}) }];
    });
  }

  /** What is a sentence and still makes no sense where it stands. */
  function misuse(s: Sentence, use: "relation" | "check"): string | undefined {
    const kindOf = (t: Term): Kind =>
      t.is === "mass" || t.is === "volume" ? t.is : t.is === "overall" ? "length" : t.is === "number" ? t.amount.kind : (size(t.name)?.given?.kind ?? "length");
    const open = (how: string) => `A relation settles something, and "${how}" leaves it open. Put this under "must hold:" to have it tested.`;
    if (use === "relation" && "how" in s && s.how !== "is") return open(s.how.slice(3));
    if (use === "relation" && s.form === "beyond") return open(s.direction);
    if (use === "relation" && s.form === "away") return `This version does not work out a place from a distance with no direction.`;
    if (use === "relation" && s.form === "long") return `How ${s.which === "long" ? "big" : s.which} a part is, is said on its own line, as in "part lid: a box, 9 mm high".`;
    if (use === "relation" && s.form === "no float") return `"no parts float" does not say where anything is. Put it under "must hold:" to have it tested.`;
    if (s.form === "compare") {
      const [a, b] = [kindOf(s.a), kindOf(s.b)];
      if (a !== b) return `This compares ${isA[a]} with ${isA[b]}.${[a, b].includes("count") ? " A number without a unit is a count." : ""}`;
      const measured = [s.a, s.b].find((t) => t.is === "mass" || t.is === "volume" || t.is === "overall");
      if (use === "relation" && measured) return `This version does not work a size out from ${measured.is === "overall" ? "how big the whole is" : isA[kindOf(measured)]}.`;
      if (use === "relation" && a === "count") return `A count is given under "sizes:", not by a relation.`;
    }
    if ("by" in s && s.by.is === "size" && kindOf(s.by) === "count") return noUnit(s.by.name);
    if ("by" in s && kindOf(s.by) !== "length") return `A length is needed here, and this is ${isA[kindOf(s.by)]}.`;
    if (s.form === "no overlap" && use === "relation") return `"no parts overlap" does not say where anything is. It is looked at for every model, so it can be left out.`;
    return undefined;
  }

  const relations = [
    ...raw.flatMap((r) => rules(r.said, "relation", r.its, r.slot, r.n)),
    ...root.relations.flatMap((r) => rules(r, "relation")),
  ];
  const mustHold = chain.flatMap((d) => d.mustHold).flatMap((r) => rules(r, "check"));
  const expect = own.expect.flatMap((r): (Rule | Overall)[] => {
    const o = /^overall:\s*(.+) wide, (.+) deep, (.+) high$/.exec(r.text);
    if (!o) return /^overall/.test(r.text) ? (wrong(`The overall size is written "overall: 800 mm wide, 286 mm deep, 1800 mm high".`, r.at), []) : rules(r, "check");
    const [wide, deep, high] = o.slice(1).map((x) => length(x, r.at));
    return wide && deep && high ? [{ wide, deep, high, text: r.text, at: r.at }] : [];
  });

  const mayFloat = root.mayFloat.flatMap(({ name, at }) => {
    const pattern = /^each (.+)$/.exec(name);
    const found = pattern ? parts.filter((p) => new RegExp(`^${pattern[1]} \\d+$`).test(p.name)).map((p) => p.name) : (names.part(name) ?? []);
    if (!found.length && !none.has(pattern?.[1] ?? "") && !problems.length) wrong(`There is no part called "${pattern?.[1] ?? name}".${meant(pattern?.[1] ?? name, parts.map((p) => p.name))}`, at);
    return found;
  });

  if (problems.length) return { problems };
  return {
    problems,
    model: {
      name: own.name, at: own.at, left: root.left, leftSaid: root.leftSaid, sizes, parts, relations, mustHold, expect, mayFloat,
      refused: own.refused, ...(own.about ?? root.about ? { about: own.about ?? root.about! } : {}),
    },
  };
}

/** "its top touches ..." with the name in place of "its", for messages. */
const tidy = (text: string, its?: string): string =>
  its ? text.replace(/^its\b/, `${its}'s`).replace(/^it\b/, its).replace(/\bits\b/g, `${its}'s`) : text;
