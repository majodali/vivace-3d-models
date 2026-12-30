// From a definition and some changed sizes to a model whose parts are all there and
// whose sentences are all read. Nothing is worked out yet.

import type { Fraction } from "./fraction.ts";
import { meant, type Problem, told } from "./outline.ts";
import { type Change, type Definition, type Dimension, type Hinge, type Left, type Material, type Pattern, type Refusal, type Said, type ShapeLine, type SizeLine, wholeNumber } from "./read.ts";
import { listed, type Names, readSentence, type Sentence, spokenOf, type Term } from "./sentence.ts";
import { type Amount, isA, type Kind, readAmount, say } from "./units.ts";

export interface Size extends SizeLine { changed: boolean }
export interface Shape { name: string; at: number; ball: boolean; dimensions: { by: Term; which: Dimension["which"] }[] }
export interface Part extends Shape { madeOf?: Material; cuts: Shape[]; joint?: Joint }
export interface Joint { to: string; at: number; hinge?: Hinge }
/** With a hinge at one angle, or with no angle, at every one that it can have. */
/** One hinge at an angle, or every angle of all those that are named. */
export interface Pose { called: string[]; angle?: Fraction }
export interface Rule { sentence: Sentence; text: string; at: number; because?: string; pose?: Pose }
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

  /** The numbers that the patterns around a line are at: "n" is 3. */
  type Slots = Record<string, number>;
  /** What a pattern goes through; a sentence or part without one is taken once. */
  function each(p: Pattern | undefined, outer: Slots = {}): Slots[] {
    if (!p) return [outer];
    if (p.slot in outer) return wrong(`"${p.slot}" already goes through the parts here. Use another letter.`, p.at), [];
    const [from, to] = [p.from, p.to].map((t) => wholeNumber(t, valueIn(outer))) as [number | string, number | string];
    for (const x of [from, to]) if (typeof x === "string") wrong(size(p.to) && !size(p.to)!.given ? `"${p.to}" is worked out, and a pattern needs a count that is given.` : x, p.at);
    if (typeof from === "string" || typeof to === "string") return [];
    if (to - from >= most) return wrong(`This would make ${to - from + 1} of them. This version stops at ${most}.`, p.at), [];
    return Array.from({ length: Math.max(0, to - from + 1) }, (_, k) => ({ ...outer, [p.slot]: from + k }));
  }
  function valueIn(slots: Slots): (name: string) => Amount | undefined {
    return (name) => (name in slots ? readAmount([String(slots[name])]) : count(name));
  }
  /** "shelf {n - 1}" with n at 3 is "shelf 2". */
  function filled(text: string, slots: Slots, at: number): string {
    return text.replace(/\{([^}]*)\}/g, (all, inside: string) => {
      const v = wholeNumber(inside, valueIn(slots));
      if (typeof v === "number") return String(v);
      wrong(`In "${all}", ${v}`, at);
      return "?";
    });
  }

  const parts: Part[] = [];
  const none = new Map<string, string>(); // a pattern that makes nothing, which is fine until one of them is needed
  const unmade: string[] = []; // parts that could not be made, for a reason already told
  const lastOf = new Map<string, string>(); // "shelf" is a pattern, and its last is "shelf 5"
  const raw: { said: Said; its: string; slots: Slots }[] = [];
  const shapes = (): Shape[] => parts.flatMap((p) => [p, ...p.cuts]);
  const names: Names = {
    part: (n) => (shapes().some((p) => p.name === n) ? n : n.startsWith("last ") ? lastOf.get(n.slice(5)) : undefined),
    size: (n) => size(n) !== undefined,
    round: (n) => shapes().some((p) => p.name === n && p.ball),
    hollow: (n) => parts.some((p) => p.cuts.some((c) => c.name === n)),
    all: { get parts() { return shapes().map((p) => p.name); }, sizes: sizes.map((s) => s.name) },
  };
  /** What a line makes, once for each number of its pattern. */
  function make(l: ShapeLine, outer: Slots, use: (made: Shape, slots: Slots) => void): void {
    const before = problems.length;
    const through = each(l.pattern, outer);
    const bare = l.name.replace(/\s*\{[^}]*\}/, "");
    if (problems.length > before) unmade.push(bare);
    else if (!through.length) none.set(bare, `from ${wholeNumber(l.pattern!.from, valueIn(outer))} to ${wholeNumber(l.pattern!.to, valueIn(outer))}`);
    for (const slots of through) {
      const made = filled(l.name, slots, l.at);
      const same = shapes().find((x) => x.name === made);
      if (same) { unmade.push(made); wrong(same.at === l.at ? `Every ${use === part ? "part" : "cut"} this makes is called "${made}". Put the number in its name, as in "${l.name} {${Object.keys(slots).at(-1)}}".` : `There are two parts called "${made}".`, ...new Set([same.at, l.at])); continue; }
      if (size(made)) wrong(`"${made}" is the name of a size and of a part.`, size(made)!.at, l.at);
      const dimensions = l.dimensions.flatMap(({ by, which }) => {
        const t = length(filled(by, slots, l.at), l.at);
        return t ? [{ by: t, which }] : [];
      });
      use({ name: made, at: l.at, ball: l.ball, dimensions }, slots);
      if (l.pattern) lastOf.set(bare, made);
      for (const said of l.relations) raw.push({ said, its: made, slots });
    }
  }
  let now: (typeof root.parts)[number];
  function part(made: Shape, slots: Slots): void {
    const madeOf = now.madeOf ?? root.madeOf;
    const p: Part = { ...made, cuts: [], ...(madeOf ? { madeOf } : {}) };
    parts.push(p);
    for (const c of now.cuts) make(c, slots, (cut) => p.cuts.push(cut));
    if (now.joints.length > 1) wrong(`${p.name} is fixed or hinged more than once. What it moves with is said once.`, ...now.joints.map((j) => j.at));
    const j = now.joints[0];
    if (j) p.joint = { to: filled(j.to, slots, j.at), at: j.at, ...(j.hinge ? { hinge: { ...j.hinge, of: j.hinge.of === "its" ? p.name : filled(j.hinge.of, slots, j.at), called: filled(j.hinge.called, slots, j.at) } } : {}) };
  }
  for (const p of root.parts) (now = p), make(p, {}, part);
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

  function rules(said: Said, use: "relation" | "check", its?: string, outer: Slots = {}): Rule[] {
    let failed = false; // a pattern that cannot be read is told of once
    return each(said.pattern, outer).flatMap((slots) => {
      if (failed) return [];
      const whole = filled(said.text, slots, said.at);
      if (whole.includes("?")) return [];
      const { text, pose, no } = posed(whole);
      if (no !== undefined) return (failed = true), wrong(no, said.at), [];
      const got = readSentence(text, its ? { ...names, its } : names);
      const why = "problem" in got ? got.problem : misuse(got.sentence, use, pose);
      if (why !== undefined || "problem" in got) {
        failed = true;
        const known = unmade.some((u) => new RegExp(`\\b${u}\\b`).test(text)) && /there is no part/.test(why ?? "");
        const empty = /there is no part/.test(why ?? "") && [...none].find(([u]) => new RegExp(`\\b${u}\\b`).test(text));
        if (empty) wrong(`There is no "${empty[0]}", as its pattern goes ${empty[1]}, and this needs one.`, said.at);
        else if (!known) wrong(why!, said.at);
        return [];
      }
      return [{ sentence: got.sentence, text: tidy(whole, its), at: said.at, ...(pose ? { pose } : {}), ...(said.because ? { because: said.because } : {}) }];
    });
  }

  /** Takes "at lid angle 90°" or "at every lid angle" off the start or the end of a sentence. After "every" there can be several. */
  function posed(text: string): { text: string; pose?: Pose; no?: string } {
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
  function misuse(s: Sentence, use: "relation" | "check", pose?: Pose): string | undefined {
    if (pose && use === "relation") return `Relations say where things are with every hinge at 0°. Put this under "must hold:" to have it tested at an angle.`;
    if (pose && s.form !== "no overlap" && s.form !== "away" && !(s.form === "compare" && [s.a, s.b].some((t) => t.is === "overall")))
      return `At an angle, this version tests "no parts overlap", "A is at least 5 mm from B", and the overall size. Sides turn with their parts, so to compare them needs more.`;
    const kindOf = (t: Term): Kind =>
      t.is === "mass" || t.is === "volume" ? t.is : t.is === "overall" ? "length" : t.is === "number" ? t.amount.kind : (size(t.name)?.given?.kind ?? "length");
    const open = (how: string) => `A relation settles something, and "${how}" leaves it open. Put this under "must hold:" to have it tested.`;
    if (use === "relation" && "how" in s && s.how !== "is") return open(s.how.slice(3));
    if (use === "relation" && s.form === "beyond") return open(s.direction);
    if (use === "relation" && s.form === "away") return `This version does not work out a place from a distance with no direction.`;
    if (use === "relation" && s.form === "long") return `How ${s.which === "long" ? "big" : s.which} a part is, is said on its own line, as in "part lid: a box, 9 mm high".`;
    if (use === "check" && s.form === "away" && [s.a, s.b].some((n) => names.hollow!(n))) return `This version measures how far parts are apart, and ${[s.a, s.b].find((n) => names.hollow!(n))} is cut away.`;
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
    ...raw.flatMap((r) => rules(r.said, "relation", r.its, r.slots)),
    ...root.relations.flatMap((r) => rules(r, "relation")),
  ];
  const mustHold = chain.flatMap((d) => d.mustHold).flatMap((r) => rules(r, "check"));
  const expect = own.expect.flatMap((r): (Rule | Overall)[] => {
    const { text, pose, no } = /overall:/.test(r.text) ? posed(r.text) : { text: r.text };
    if (no) return wrong(no, r.at), [];
    const o = /^overall:\s*(.+) wide, (.+) deep, (.+) high$/.exec(text);
    if (!o) return /^overall:/.test(text) ? (wrong(`The overall size is written "overall: 800 mm wide, 286 mm deep, 1800 mm high".`, r.at), []) : rules(r, "check");
    const [wide, deep, high] = o.slice(1).map((x) => length(x, r.at));
    return wide && deep && high ? [{ wide, deep, high, text: r.text, at: r.at, ...(pose ? { pose } : {}) }] : [];
  });

  joints();
  const mayFloat = root.mayFloat.flatMap(({ name, at }) => {
    const pattern = /^each (.+)$/.exec(name);
    const found = pattern ? parts.filter((p) => new RegExp(`^${pattern[1]} \\d+$`).test(p.name)).map((p) => p.name) : parts.filter((p) => p.name === names.part(name)).map((p) => p.name);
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
        if (!parts.some((x) => x.name === n) && !unmade.includes(n)) return wrong(`There is no part called "${n}".${meant(n, parts.map((x) => x.name))}`, p.joint.at);
      const h = p.joint.hinge;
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
    const owner = (n: string) => parts.find((p) => p.name === n || p.cuts.some((c) => c.name === n))!.name;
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

/** "its top touches ..." with the name in place of "its", for messages. */
const tidy = (text: string, its?: string): string =>
  its ? text.replace(/^its\b/, `${its}'s`).replace(/^it\b/, its).replace(/\bits\b/g, `${its}'s`) : text;
