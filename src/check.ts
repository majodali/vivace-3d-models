// Tests what a model claims, on the positions that were worked out.

import type { Model, Overall, Pose, Rule } from "./build.ts";
import { build } from "./build.ts";
import type { Engine } from "./engines/engine.ts";
import { own } from "./engines/own.ts";
import { Fraction } from "./fraction.ts";
import { type Angles, type Motion, motionOf, roundTurned } from "./motion.ts";
import type { Problem } from "./outline.ts";
import type { Change, Definition } from "./read.ts";
import { axisOf, type Compare, type Direction, opposite, type Place, sayPlace, type Sentence, type Term } from "./sentence.ts";
import { against, compareDistance, distance, greater, groups, lengthOf, longs, meeting, pieces, round, type Solid, volume } from "./solids.ts";
import { type Unasked, unasked } from "./unasked.ts";
import { type Amount, readAmount, say } from "./units.ts";
import { along, type Box, endOf, listed, type Placed, sums, valueOf, type Worked, workOut } from "./work.ts";

export interface Checked {
  text: string; at: number; holds: boolean; found: string; because?: string;
  /** The parts that it is about, for a view to point at. */
  parts?: string[];
}
export type Verdict = "sound" | "not sound" | "open" | "contradiction" | "cannot be read";

export interface Report {
  name: string;
  /** Sizes changed for this report alone. */
  changes: Change[];
  verdict: Verdict;
  /** What is wrong with the model. */
  problems: Problem[];
  model?: Model;
  worked?: Worked;
  mustHold: Checked[];
  /** What the file says of this version, and whether that is right. */
  expected: Checked[];
  refused: Checked[];
  /** What was not looked at, as nobody asked. */
  unasked?: Unasked;
  /** Where its hinges take it. */
  motion?: Motion;
  /** How many times two turned parts were looked at, and the second engine that looked at the same. */
  turned?: { looks: number; second?: string };
  /** How many versions were tried over the ranges that sizes have, and which. */
  ranges?: { tried: number; how: string };
  volume?: Fraction;
  mass?: Fraction;
}

/** `second` is asked everything that is asked of the tool's own engine about turned parts, and has to agree. */
export function check(models: Definition[], name: string, changes: Change[] = [], second?: Engine): Report {
  const { model, problems } = build(models, name, changes);
  const none = { changes, mustHold: [], expected: [], refused: [] };
  if (!model) return { name, verdict: "cannot be read", problems, ...none };
  const outcome = workOut(model);
  if (outcome.is !== "worked out") return { name, verdict: outcome.is, problems: outcome.problems, model, ...none };

  const w = outcome.worked;
  const value = valueOf(w);
  const differences = sums(model.left);
  const solids = new Map<string, Solid>(w.parts.flatMap((p) => [[p.part.name, p.solid], ...p.cuts.map((c): [string, Solid] => [c.shape.name, { box: c.box, ball: false, cuts: [] }])] as [string, Solid][]));
  const solid = (name: string) => solids.get(name)!;

  // sizes the wrong way round, before anything is measured on them: a size by its name
  // first, since the parts that take it would only say the same again
  for (const s of w.sizes) if (!s.given && s.value.sign() <= 0) problems.push({ text: `${s.name} would be ${say(s.value, s.unit)}.`, at: s.from });
  if (!problems.length) for (const { shape, box, from } of w.parts.flatMap((p) => [{ shape: p.part, box: p.box, from: p.from }, ...p.cuts]))
    for (const [i, long] of longs(box).slice(0, shape.ball ? 1 : 3).entries())
      if (long.sign() <= 0) problems.push({ text: `${shape.name} would be ${say(long, "mm")} ${shape.ball ? "across" : measures[i]}.`, at: from });
  if (!problems.length) for (const p of w.parts)
    if (!pieces(p.solid).length) problems.push({ text: `Nothing is left of ${p.part.name}, once ${listed(p.cuts.map((c) => c.shape.name))} ${p.cuts.length > 1 ? "are" : "is"} cut from it.`, at: [p.part.at, ...p.cuts.map((c) => c.shape.at)] });
  const sized = !problems.length;
  const motion = sized ? motionOf(model, w) : undefined;
  if (motion) problems.push(...motion.problems);
  const moves = !!motion && !motion.problems.length;
  let looks = 0; // at two turned parts

  // the solver is not trusted: every relation is tried on its answer
  for (const r of model.relations) {
    if (differences(r.sentence).some((d) => !value(d).isZero())) problems.push({ text: `The tool's own answer does not meet "${r.text}". This is a fault in the tool.`, at: [r.at] });
    else if (sized && (r.sentence.form === "touches" || r.sentence.form === "touches middle") && !meet(r.sentence)) problems.push({ text: `${r.text}: ${r.sentence.form === "touches" ? "they are level, and do not meet anywhere" : "there is nothing there to touch"}.`, at: [r.at] });
  }
  if (sized) {
    const clashes = new Map<string, { text: string; at: number[]; more: number; parts: string[]; shared: Box[] }>(); // pairs from the same two lines are told together
    for (const [i, a] of w.parts.entries())
      for (const b of w.parts.slice(i + 1)) {
        const { shared, deep } = meeting(a.solid, b.solid);
        if (!shared.length) continue;
        const at = [...new Set([a.part.at, b.part.at])];
        const told = clashes.get(at.join());
        const by = deep ? `${say(deep, "mm")} deep` : "by " + longs(round(shared)).map((l) => say(l, "mm")).join(" x ");
        if (told) (told.more++, told.parts.push(a.part.name, b.part.name), told.shared.push(...shared));
        else clashes.set(at.join(), { text: `${a.part.name} and ${b.part.name} overlap, ${by}`, at, more: 0, parts: [a.part.name, b.part.name], shared });
      }
    for (const { text, at, more, parts, shared } of clashes.values()) problems.push({ text: `${text}${more ? `, and ${more} more pair${more > 1 ? "s" : ""} from the same lines` : ""}.`, at, parts, shared });
  }

  const volumes = w.parts.map((p) => volume(p.solid));
  const cubic = new Fraction(1n, 10n ** 9n); // mm3 in m3
  const mass = model.parts.every((p) => p.madeOf)
    ? volumes.reduce((t, v, i) => t.add(v.mul(cubic).mul(model.parts[i]!.madeOf!.density.value)), Fraction.zero)
    : undefined;

  const mustHold = model.mustHold.map((r) => tryRule(r, false));
  for (const c of mustHold) if (!c.holds && c.found !== later && c.found !== already) problems.push({ text: `${c.found}${c.because ? `, because ${c.because}` : ""}.`, at: [c.at], ...(c.parts ? { parts: c.parts } : {}) });

  // the ranges and the versions to be refused are of the model as written
  const ranges = changes.length || problems.length ? undefined : overRanges(models, name, model);
  if (ranges) problems.push(...ranges.problems);

  const expected = changes.length ? [] : model.expect.map((e) => ("sentence" in e ? tryRule(e, true) : tryOverall(e)));
  return {
    name, changes, model, worked: w, unasked: unasked(model), ...(moves ? { motion: motion! } : {}), ...(looks ? { turned: { looks, ...(second ? { second: second.name } : {}) } } : {}), mustHold, problems, volume: volumes.reduce((a, b) => a.add(b), Fraction.zero), ...(mass ? { mass } : {}),
    ...(ranges ? { ranges: { tried: ranges.tried, how: ranges.how } } : {}),
    verdict: problems.length ? "not sound" : "sound",
    expected,
    refused: changes.length ? [] : model.refused.map((r) => {
      const text = sayChanges(r.changes);
      const tried = check(models, name, r.changes);
      const base = { text, at: r.at, ...(r.because ? { because: r.because } : {}) };
      if (tried.verdict === "sound") return { ...base, holds: false, found: "nothing is wrong with it" };
      const reasons = [...tried.mustHold.filter((c) => !c.holds).map((c) => c.found), ...tried.problems.map((p) => p.text.replace(/\.$/, ""))];
      const same = reasons.some((found) => sameReason(r.because!, found));
      return { ...base, holds: same, found: same ? "refused, for the reason given" : `it is refused, and for another reason than the one given: ${reasons[0]}` };
    }),
  };

  function term(t: Term, overall = w.overall): { value: Fraction; unit: string; within: Fraction; name: string } | undefined {
    if (t.is === "number") return { value: t.amount.value, unit: t.amount.unit, within: t.amount.within, name: "" };
    const is = (value: Fraction, unit: string, name: string) => ({ value, unit, within: Fraction.zero, name });
    if (t.is === "mass") return mass && is(mass, "kg", "mass");
    if (t.is === "volume") return is(volume(solid(t.of)), "mm3", `${t.of}'s volume`);
    if (t.is === "overall") return is(longs(overall)[measures.indexOf(t.which)]!, "mm", `overall ${{ wide: "width", deep: "depth", high: "height" }[t.which]}`);
    const s = w.sizes.find((x) => x.name === t.name)!;
    return is(s.value, s.unit, s.name);
  }

  /** The angles that a pose stands for: the one it names, or each degree of what the hinge can do. */
  function anglesOf(p: Pose): Fraction[] {
    if (p.angle) return [p.angle];
    const { from, to } = motion!.hinges.find((h) => h.called === p.called)!;
    const steps = Math.max(20, Math.ceil(to.sub(from).toNumber()));
    return Array.from({ length: steps + 1 }, (_, i) => {
      const each = steps === 20 ? from.add(to.sub(from).mul(new Fraction(BigInt(i), 20n))) : from.add(Fraction.of(i));
      return each.compare(to) > 0 ? to : each;
    });
  }
  /** Asks the tool's own engine, and the second one if there is one. Where they do not agree, one of them is wrong. */
  function ask(what: "into" | "between", a: string, b: string, turns: ReturnType<Motion["turns"]>, where: string): number {
    const [p, q] = [a, b].map((n) => ({ solid: solid(n), turn: turns(n) })) as [Parameters<Engine["into"]>[0], Parameters<Engine["into"]>[1]];
    const found = own[what](p, q);
    if (p.turn === q.turn) return found;
    looks++;
    if (!second) return found;
    const other = second[what](p, q);
    const off = second.error(p.solid) + second.error(q.solid) + 1e-6 * Math.max(...longs(w.overall).map((l) => l.toNumber()));
    const agree = what === "between" ? Math.abs(found - other) <= off : found > 0 === other > 0 || (found > 0 && found <= off);
    if (!agree) problems.push({ text: `${where}, the tool's own engine and ${second.name} do not agree on whether ${a} and ${b} ${what === "into" ? "overlap" : "are so far apart"}. This is a fault in one of them, so neither is to be relied on here.`, at: [] });
    return found;
  }

  function tryRule(r: Rule, rounded: boolean): Checked {
    if (!r.pose) return tryIt(r, rounded);
    if (!moves) return { text: r.text, at: r.at, holds: false, found: later };
    const { called } = r.pose;
    const angles = anglesOf(r.pose);
    const all = angles.map((angle) => ({ angle, where: `at ${called} ${say(angle, "°")}`, angles: { [called]: angle } as Angles }));
    const tried = `${all.length} angles from ${say(angles[0]!, "°")} to ${say(angles.at(-1)!, "°")}`;
    const s = r.sentence;
    const base = { text: r.text, at: r.at, ...(r.because ? { because: r.because } : {}) };
    if (s.form === "no overlap") {
      const clashes = new Map<string, { a: string; b: string; at: number[]; deep: number }>();
      let always = false;
      for (const [i, x] of all.entries()) {
        const turns = motion!.turns(x.angles);
        for (const [k, { part: a }] of w.parts.entries())
          for (const { part: b } of w.parts.slice(k + 1)) {
            if (turns(a.name) === turns(b.name)) { // they go together, so they are as they were
              if (!i && meeting(solid(a.name), solid(b.name)).shared.length) always = true;
              continue;
            }
            const deep = ask("into", a.name, b.name, turns, capital(x.where));
            if (!deep) continue;
            const c = clashes.get(`${a.name}|${b.name}`) ?? { a: a.name, b: b.name, at: [], deep: 0 };
            clashes.set(`${a.name}|${b.name}`, { ...c, at: [...c.at, i], deep: Math.max(c.deep, deep) });
          }
      }
      if (!clashes.size && always) return { ...base, holds: false, found: already };
      if (!clashes.size) return { ...base, holds: true, found: all.length > 1 ? `none do, at ${tried}` : "none do" };
      const told = [...clashes.values()].map(({ a, b, at, deep }) => {
        const [first, last] = [say(angles[at[0]!]!, "°"), say(angles[at.at(-1)!]!, "°")];
        const unbroken = at.at(-1)! - at[0]! === at.length - 1;
        return `${a} and ${b} overlap ${at.length < 2 ? `at ${called} ${first}` : unbroken ? `from ${called} ${first} to ${last}` : `at ${at.length} angles between ${called} ${first} and ${last}`}, by ${tell(deep)}${at.length < 2 ? "" : " at the worst"}`;
      });
      return { ...base, holds: false, found: `${told.slice(0, 3).join("; ")}${told.length > 3 ? `; and so do ${told.length - 3} more pairs` : ""}`, parts: [...clashes.values()].flatMap((c) => [c.a, c.b]) };
    }
    const each = all.map((x) => ({ ...x, ...tryIt(r, rounded, x) }));
    if (each.length < 2) return { ...base, holds: each[0]!.holds, found: each[0]!.found, ...(each[0]!.parts ? { parts: each[0]!.parts } : {}) };
    // the angle at which it is nearest to failing, or fails worst
    const least = "how" in s && (s.how === "is at least" || s.how === "is more than");
    const failing = each.filter((x) => !x.holds);
    const worst = (failing.length ? failing : each).reduce((a, b) => ((least ? b.value! < a.value! : b.value! > a.value!) ? b : a));
    return { ...base, holds: !failing.length, found: `${worst.where}, ${worst.found}${failing.length ? `, and it fails at ${failing.length} of ${tried}` : `, which is the ${least ? "least" : "most"} of ${tried}`}`, ...(worst.parts ? { parts: worst.parts } : {}) };
  }
  /** A depth or a distance that is not exact. */
  function tell(mm: number): string {
    return say(new Fraction(BigInt(Math.round(mm * 1e6)), 1000000n), "mm");
  }

  /** `rounded`: right to the digits written, as under "expect:". */
  function tryIt(r: Rule, rounded: boolean, pose?: { where: string; angles: Angles }): Checked & { value?: number } {
    const s = r.sentence;
    const done = (holds: boolean, found: string, parts?: string[]): Checked => ({ text: r.text, at: r.at, holds, found, ...(r.because ? { because: r.because } : {}), ...(parts ? { parts } : {}) });
    const turns = pose && motion!.turns(pose.angles);
    const overall = turns ? roundTurned(w.parts.map((p) => ({ solid: p.solid, turn: turns(p.part.name) }))) : w.overall;
    const limit = "how" in s ? term(s.form === "compare" ? s.b : s.by, overall) : undefined;
    const within = rounded && limit ? limit.within : Fraction.zero;
    /** "is 740 mm, and must be at most 700 mm" */
    const asked = (how: Compare): string => {
      const what = limit!.name ? `${limit!.name}, which is ${say(limit!.value, limit!.unit)}` : say(limit!.value, limit!.unit);
      return how === "is" ? `, and not ${what}` : `, and must be ${how.slice(3)} ${what}`;
    };
    /** In the unit the author wrote, unless digits would be lost by it. */
    const tell = (value: Fraction, own = "mm"): string => {
      const unit = (limit && !limit.name && limit.unit) || own;
      return say(value, /^about/.test(say(value, unit)) ? own : unit);
    };

    switch (s.form) {
      case "compare": {
        const a = term(s.a, overall);
        if (!a || !limit) return done(false, `there is no mass, as ${model!.parts.find((p) => !p.madeOf)!.name} is not made of anything`);
        const holds = holding(s.how, a.value.compare(limit.value), a.value.sub(limit.value).abs().compare(within) <= 0);
        return { ...done(holds, `${a.name || "it"} is ${tell(a.value, a.unit)}${holds ? "" : asked(s.how)}`), value: a.value.toNumber() };
      }
      case "long": {
        const all = (s.of ? [s.of] : w.parts.map((p) => p.part.name)).map((name) => {
          const three = longs(round(pieces(solid(name))));
          return { name, long: s.which === "long" ? three.reduce(greater) : three[measures.indexOf(s.which)]! };
        });
        const bad = all.filter(({ long }) => !holding(s.how, long.compare(limit!.value), long.sub(limit!.value).abs().compare(within) <= 0));
        const [first] = bad;
        if (first) return done(false, `${first.name} is ${tell(first.long)} ${s.which}${asked(s.how)}${bad.length > 1 ? `; the same goes for ${listed(bad.slice(1).map((b) => b.name))}` : ""}`, bad.map((b) => b.name));
        const least = s.how === "is at least" || s.how === "is more than";
        const nearest = all.reduce((a, b) => ((least ? b.long.compare(a.long) : a.long.compare(b.long)) < 0 ? b : a));
        return done(true, `${nearest.name} is ${tell(nearest.long)} ${s.which}`);
      }
      case "away": {
        if (turns) {
          const mm = ask("between", s.a, s.b, turns, capital(pose!.where));
          const by = new Fraction(BigInt(Math.round(mm * 1e9)), 1000000000n); // 9 places are enough for what is only known to about 15 digits
          const holds = holding(s.how, by.compare(limit!.value), by.sub(limit!.value).abs().compare(within) <= 0);
          return { ...done(holds, `${s.a} is ${tell(by)} from ${s.b}${holds ? "" : asked(s.how)}`, holds ? undefined : [s.a, s.b]), value: mm };
        }
        const d = distance(solid(s.a), solid(s.b));
        const near = compareDistance(d, limit!.value.sub(within)) >= 0 && compareDistance(d, limit!.value.add(within)) <= 0;
        const holds = holding(s.how, compareDistance(d, limit!.value), near);
        return done(holds, `${s.a} is ${tell(lengthOf(d))} from ${s.b}${holds ? "" : asked(s.how)}`, holds ? undefined : [s.a, s.b]);
      }
      case "beyond": {
        const by = value(along(s.a, s.direction, s.b, model!.left));
        return done(by.sign() > 0, `${way(s.a, by, s.direction, s.b)}${by.sign() > 0 ? "" : `, and must be ${s.direction} it`}`);
      }
      case "apart": {
        const by = value(along(s.a, s.direction, s.b, model!.left));
        const holds = holding(s.how, by.compare(limit!.value), by.sub(limit!.value).abs().compare(within) <= 0);
        return done(holds, `${way(s.a, by, s.direction, s.b, tell)}${holds ? "" : `${asked(s.how)} ${s.direction} it`}`);
      }
      case "inset": {
        const all = s.pairs.map(([a, b]) => {
          // inside a right is to the left of it
          const [inward] = (Object.keys(opposite) as Direction[]).filter((d) => sideOf[d] === b.side);
          const d = s.which === "outside" ? inward! : opposite[inward!];
          return { a, b, by: value(along(a, d, b, model!.left)) };
        });
        const bad = all.find(({ by }) => !holding(s.how, by.compare(limit!.value), by.sub(limit!.value).abs().compare(within) <= 0));
        const say1 = ({ a, b, by }: (typeof all)[number]) => `${sayPlace(a)} is ${tell(by.abs())} ${by.sign() < 0 ? { inside: "outside", outside: "inside" }[s.which] : s.which} ${sayPlace(b)}`;
        return bad ? done(false, `${say1(bad)}${asked(s.how)} ${s.which} it`) : done(true, all.length > 1 ? "it is so" : say1(all[0]!));
      }
      case "no overlap": {
        const some = w.parts.some((a, i) => w.parts.slice(i + 1).some((b) => meeting(a.solid, b.solid).shared.length));
        return done(!some, some ? already : "none do");
      }
      case "no float": {
        const bound = (p: Placed) => !model!.mayFloat.includes(p.part.name);
        // the structure as a whole is the group with the most parts that have to be in it
        const all = groups(w.parts, (a: Placed, b: Placed) => a.part.joint?.to === b.part.name || b.part.joint?.to === a.part.name || meeting(a.solid, b.solid).touch);
        const main = all.reduce((a, b) => (b.filter(bound).length > a.filter(bound).length ? b : a));
        const loose = w.parts.filter((p) => bound(p) && !main.includes(p)).map((p) => p.part.name);
        const to = main.map((p) => p.part.name);
        return done(!loose.length, loose.length ? `${listed(loose)} float${loose.length > 1 ? "" : "s"}: nothing links ${loose.length > 1 ? "them" : "it"} to ${listed(to)}` : "none do", loose.length ? loose : undefined);
      }
      case "touches":
      case "touches middle":
      case "level":
      case "centred": {
        const worst = differences(s).map((d) => value(d).abs()).reduce(greater);
        if (!worst.isZero()) return done(false, `"${r.text}" is out by ${say(worst, "mm")}`);
        if (s.form === "touches" && !meet(s)) return done(false, `${r.text}: they are level, and do not meet anywhere`);
        if (s.form === "touches middle" && !meet(s)) return done(false, `${r.text}: there is nothing there to touch`);
        return done(true, "it is so");
      }
    }
  }

  function way(a: Place, by: Fraction, d: Direction, b: Place, tell = (v: Fraction) => say(v, "mm")): string {
    return by.isZero() ? `${sayPlace(a)} is level with ${sayPlace(b)}` : `${sayPlace(a)} is ${tell(by.abs())} ${by.sign() < 0 ? opposite[d] : d} ${sayPlace(b)}`;
  }

  function tryOverall(o: Overall): Checked {
    const said = [o.wide, o.deep, o.high].map((t) => term(t)!);
    if (o.pose && !moves) return { text: o.text, at: o.at, holds: false, found: later };
    const boxes = o.pose ? anglesOf(o.pose).map((a) => roundTurned(w.parts.map((p) => ({ solid: p.solid, turn: motion!.turns({ [o.pose!.called]: a })(p.part.name) })))) : [w.overall];
    const bad = boxes.find((b) => !longs(b).every((l, i) => l.sub(said[i]!.value).abs().compare(said[i]!.within) <= 0));
    return { text: o.text, at: o.at, holds: !bad, found: `it is ${sayBox(bad ?? boxes[0]!, said[0]!.unit)}` };
  }

  /** Is there something of each where they are to touch? */
  function meet(s: Extract<Sentence, { form: "touches" | "touches middle" }>): boolean {
    // what stands in a cut touches the part that it is cut from
    const of = (n: string) => solid(w.parts.find((p) => p.cuts.some((c) => c.shape.name === n))?.part.name ?? n);
    const [a, b] = [of(s.form === "touches" ? s.a.of : s.a), of(s.b.of)];
    const axis = axisOf[s.b.side];
    return a.ball || b.ball ? meeting(a, b).touch : against(a, b, axis, solid(s.b.of).box[axis][endOf(s.b.side, model!.left)]);
  }
}

const measures = ["wide", "deep", "high"] as const;
/** Of a check at an angle, when something is wrong that has to be mended before there is an angle. */
const later = "this cannot be looked at until that is mended";
/** Overlap is looked at whether it is asked for or not, so it has been told. */
const already = "some do";
const sideOf: Record<Direction, Place["side"]> = { "right of": "right", "left of": "left", behind: "back", "in front of": "front", above: "top", below: "bottom" };

/** `by` is how what there is compares with what is asked, and `near` is whether it is that to the digits written. */
const holding = (how: Compare, by: -1 | 0 | 1, near: boolean): boolean =>
  ({ is: near, "is at least": by >= 0, "is at most": by <= 0, "is more than": by > 0, "is less than": by < 0 })[how];

/** More versions than this are not tried together, but each size on its own. */
const together = 256;

/** Tries a model over the ranges its sizes have. */
function overRanges(models: Definition[], name: string, model: Model): { tried: number; how: string; problems: Problem[] } | undefined {
  const ranged = model.sizes.filter((s) => s.range);
  if (!ranged.length) return undefined;
  /** So many values, evenly from one end to the other, without the one that is written. */
  const values = (s: (typeof ranged)[number], steps: number): Change[] => {
    const [from, to] = s.range!.map((r) => r.value) as [Fraction, Fraction];
    const whole = s.given!.kind === "count";
    return Array.from({ length: steps + 1 }, (_, i) => new Fraction(BigInt(i), BigInt(steps)).mul(to.sub(from)))
      .map((v) => from.add(whole ? Fraction.of(Math.floor(v.toNumber())) : v))
      .filter((v) => v.compare(s.given!.value)).map((value) => ({ size: s.name, to: { ...s.given!, value }, at: 0 }));
  };
  const numbers = (s: (typeof ranged)[number]) => Number(s.range![1].value.sub(s.range![0].value).n);
  const isCount = (s: (typeof ranged)[number]) => s.given!.kind === "count";
  const most = 20; // of a count with more numbers than that, some are left out
  const ends = ranged.map((s) => (isCount(s) ? (numbers(s) ? values(s, Math.min(numbers(s), most)) : []) : values(s, 1)));
  const between = ranged.flatMap((s) => (isCount(s) ? [] : values(s, 10).slice(1, -1)));
  const many = ends.reduce((n, v) => n * (v.length + 1), 1) > together;
  const versions: Change[][] = [
    ...(many ? ends.flat().map((c) => [c]) : ends.reduce<Change[][]>((all, v) => all.flatMap((a) => [a, ...v.map((c) => [...a, c])]), [[]]).filter((v) => v.length)),
    ...between.map((c) => [c]),
  ].sort((a, b) => a.length - b.length); // what is wrong is told with as few changes as will do

  const failed = versions.flatMap((v) => {
    const r = check(models, name, v);
    return r.problems.length ? [{ v, first: r.problems[0]! }] : [];
  });
  const told: typeof failed = [];
  for (const f of failed) if (told.length < 3 && !told.some((t) => t.first.at.join() === f.first.at.join())) told.push(f);
  const more = failed.length - told.length;
  const each = [
    ...(ranged.some((s) => !isCount(s)) ? ["each length at both ends and at steps between"] : []),
    ...(ranged.some(isCount) ? [ranged.some((s) => isCount(s) && numbers(s) > most) ? `${most + 1} of the numbers of each count` : "each number of each count"] : []),
  ].join(", and ");
  return {
    tried: versions.length + 1,
    how: `${each}, ${ranged.length < 2 ? "with the rest as written" : many ? "one size at a time" : "one size at a time, and the ends in every combination"}`,
    problems: told.map(({ v, first }, i) => ({
      text: `${capital(sayChanges(v))}: ${first.text}${i === told.length - 1 && more ? ` ${more} more of the ${versions.length + 1} versions tried fail${more > 1 ? "" : "s"} as well.` : ""}`,
      at: [...ranged.filter((s) => v.some((c) => c.size === s.name)).map((s) => s.at), ...first.at],
    })),
  };
}

/** Is the reason given the one found? Word for word, with numbers right to the digits written. */
function sameReason(because: string, found: string): boolean {
  const [a, b] = [because, found].map((t) => t.replace(/\babout /g, "").split(/(?<=\S)(?=,)|\s+/)) as [string[], string[]];
  return a.length === b.length && a.every((word, i) => {
    if (word === b[i]) return true;
    const [said, is] = [readAmount([word]), readAmount([b[i]!])] as (Amount | undefined)[];
    return !!said && !!is && is.value.sub(said.value).abs().compare(said.within) <= 0;
  });
}

const capital = (s: string): string => s[0]!.toUpperCase() + s.slice(1);
export const sayChanges = (cs: Change[]): string => cs.map((c) => `with ${c.size}: ${say(c.to.value, c.to.unit)}`).join(", ");
export const sayOverall = (w: Worked, unit: string): string => sayBox(w.overall, unit);
export const sayBox = (b: Box, unit: string): string => longs(b).map((l, i) => `${say(l, unit)} ${measures[i]}`).join(", ");
