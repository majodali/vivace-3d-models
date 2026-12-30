// Tests what a model claims, on the positions that were worked out.

import type { Model, Overall, Rule } from "./build.ts";
import { build } from "./build.ts";
import { Fraction } from "./fraction.ts";
import type { Problem } from "./outline.ts";
import type { Change, Definition } from "./read.ts";
import { type Place, type Sentence, type Term } from "./sentence.ts";
import { type Amount, readAmount, say } from "./units.ts";
import { axes, type Box, sums, valueOf, type Worked, workOut } from "./work.ts";

export interface Checked { text: string; at: number; holds: boolean; found: string; because?: string }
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
  volume?: Fraction;
  mass?: Fraction;
}

export function check(models: Definition[], name: string, changes: Change[] = []): Report {
  const { model, problems } = build(models, name, changes);
  const none = { changes, mustHold: [], expected: [], refused: [] };
  if (!model) return { name, verdict: "cannot be read", problems, ...none };
  const outcome = workOut(model);
  if (outcome.is !== "worked out") return { name, verdict: outcome.is, problems: outcome.problems, model, ...none };

  const w = outcome.worked;
  const value = valueOf(w);
  const differences = sums(model.left);
  const boxes = new Map(w.parts.map((p) => [p.part.name, p.box]));

  // sizes the wrong way round, before anything is measured on them: a size by its name
  // first, since the parts that take it would only say the same again
  for (const s of w.sizes) if (!s.given && s.value.sign() <= 0) problems.push({ text: `${s.name} would be ${say(s.value, s.unit)}.`, at: s.from });
  if (!problems.length) for (const { part, box } of w.parts)
    for (const [x, word] of [["x", "wide"], ["y", "deep"], ["z", "high"]] as const) {
      const long = box[x][1].sub(box[x][0]);
      if (long.sign() <= 0) problems.push({ text: `${part.name} would be ${say(long, "mm")} ${word}.`, at: w.parts.find((p) => p.part === part)!.from });
    }
  const sized = !problems.length;

  // the solver is not trusted: every relation is tried on its answer
  for (const r of model.relations) {
    if (differences(r.sentence).some((d) => !value(d).isZero())) problems.push({ text: `The tool's own answer does not meet "${r.text}". This is a fault in the tool.`, at: [r.at] });
    else if (sized && r.sentence.form === "touches" && !meet(r.sentence)) problems.push({ text: `${r.text}: they are level, and do not meet anywhere.`, at: [r.at] });
  }
  if (sized) {
    const clashes = new Map<string, { text: string; at: number[]; more: number; parts: string[]; shared: Box[] }>(); // pairs from the same two lines are told together
    for (const [i, a] of w.parts.entries())
      for (const b of w.parts.slice(i + 1)) {
        const shared = common(a.box, b.box);
        if (!shared) continue;
        const at = [...new Set([a.part.at, b.part.at])];
        const told = clashes.get(at.join());
        if (told) (told.more++, told.parts.push(a.part.name, b.part.name), told.shared.push(shared));
        else clashes.set(at.join(), { text: `${a.part.name} and ${b.part.name} overlap, by ${axes.map((x) => say(shared[x][1].sub(shared[x][0]), "mm")).join(" x ")}`, at, more: 0, parts: [a.part.name, b.part.name], shared: [shared] });
      }
    for (const { text, at, more, parts, shared } of clashes.values()) problems.push({ text: `${text}${more ? `, and ${more} more pair${more > 1 ? "s" : ""} from the same lines` : ""}.`, at, parts, shared });
  }

  const volumes = w.parts.map(({ box }) => axes.map((x) => box[x][1].sub(box[x][0])).reduce((a, b) => a.mul(b)));
  const volume = volumes.reduce((a, b) => a.add(b), Fraction.zero);
  const cubic = new Fraction(1n, 10n ** 9n); // mm3 in m3
  const mass = model.parts.every((p) => p.madeOf)
    ? volumes.reduce((t, v, i) => t.add(v.mul(cubic).mul(model.parts[i]!.madeOf!.density.value)), Fraction.zero)
    : undefined;

  const mustHold = model.mustHold.map((r) => tryIt(r, false));
  for (const c of mustHold) if (!c.holds) problems.push({ text: `${c.found}${c.because ? `, because ${c.because}` : ""}.`, at: [c.at] });

  return {
    name, changes, model, worked: w, mustHold, problems, volume, ...(mass ? { mass } : {}),
    verdict: problems.length ? "not sound" : "sound",
    expected: changes.length ? [] : model.expect.map((e) => ("sentence" in e ? tryIt(e, true) : tryOverall(e))),
    refused: changes.length ? [] : model.refused.map((r) => {
      const text = sayChanges(r.changes);
      const tried = check(models, name, r.changes);
      const base = { text, at: r.at, ...(r.because ? { because: r.because } : {}) };
      if (tried.verdict === "sound") return { ...base, holds: false, found: "nothing is wrong with it" };
      if (tried.verdict === "cannot be read") return { ...base, holds: false, found: tried.problems[0]!.text };
      const same = tried.mustHold.some((c, i) => !c.holds && sameReason(r.because!, tried.model!.mustHold[i]!, c, tried.worked!));
      const other = tried.problems.some((p) => p.text.replace(/\.$/, "") === r.because);
      const why = tried.mustHold.find((c) => !c.holds)?.found ?? tried.problems[0]!.text.replace(/\.$/, "");
      return { ...base, holds: same || other, found: same || other ? "refused, for the reason given" : `it is refused, and for another reason than the one given: ${why}` };
    }),
  };

  function term(t: Term): { value: Fraction; unit: string; within: Fraction; says: string } | undefined {
    if (t.is === "number") return { value: t.amount.value, unit: t.amount.unit, within: t.amount.within, says: say(t.amount.value, t.amount.unit) };
    if (t.is === "mass") return mass && { value: mass, unit: "kg", within: Fraction.zero, says: say(mass, "kg") };
    const s = w.sizes.find((x) => x.name === t.name)!;
    return { value: s.value, unit: s.unit, within: Fraction.zero, says: say(s.value, s.unit) };
  }

  /** `rounded`: right to the digits written, as under "expect:". */
  function tryIt(r: Rule, rounded: boolean): Checked {
    const s = r.sentence;
    const done = (holds: boolean, found: string): Checked => ({ text: r.text, at: r.at, holds, found, ...(r.because ? { because: r.because } : {}) });
    if (s.form === "compare") {
      const [a, b] = [term(s.a), term(s.b)];
      if (!a || !b) return done(false, `there is no mass, as ${model!.parts.find((p) => !p.madeOf)!.name} is not made of anything`);
      const by = a.value.compare(b.value);
      const near = a.value.sub(b.value).abs().compare(rounded ? b.within : Fraction.zero) <= 0;
      const holds = { is: near, "is at least": by >= 0, "is at most": by <= 0, "is more than": by > 0, "is less than": by < 0 }[s.how];
      const name = s.a.is === "size" ? s.a.name : s.a.is === "mass" ? "mass" : "it";
      const other = s.b.is === "size" ? `${s.b.name}, which is ${b.says}` : b.says;
      return done(holds, holds ? `${name} is ${say(a.value, s.b.is === "number" ? b.unit : a.unit)}` : s.how === "is" ? `${name} is ${say(a.value, b.unit || a.unit)}, and not ${other}` : `${name} is ${say(a.value, a.unit)}, and must be ${s.how.slice(3)} ${other}`);
    }
    if (s.form === "no overlap") {
      const some = w.parts.some((a, i) => w.parts.slice(i + 1).some((b) => common(a.box, b.box)));
      return done(!some, some ? "some do" : "none do");
    }
    const within = rounded && (s.form === "apart" || s.form === "inset") && s.by.is === "number" ? s.by.amount.within : Fraction.zero;
    const off = differences(s).map((d) => value(d).abs()).filter((d) => d.compare(within) > 0);
    const worst = off.reduce((a, b) => (a.compare(b) > 0 ? a : b), Fraction.zero);
    if (!off.length && s.form === "touches" && !meet(s)) return done(false, `${r.text}: they are level, and do not meet anywhere`);
    return done(!off.length, off.length ? `"${r.text}" is out by ${say(worst, "mm")}` : "it is so");
  }

  function tryOverall(o: Overall): Checked {
    const sizes = axes.map((x) => w.overall[x][1].sub(w.overall[x][0]));
    const said = [o.wide, o.deep, o.high].map((t) => term(t)!);
    const holds = sizes.every((l, i) => l.sub(said[i]!.value).abs().compare(said[i]!.within) <= 0);
    return { text: o.text, at: o.at, holds, found: `it is ${sayOverall(w, said[0]!.unit)}` };
  }

  /** Do two sides that lie in one plane have a point in common? */
  function meet(s: Extract<Sentence, { form: "touches" }>): boolean {
    const [a, b] = [boxes.get(s.a.of)!, boxes.get(s.b.of)!];
    const face = (p: Place): string => ({ left: "x", right: "x", front: "y", back: "y", bottom: "z", top: "z" })[p.side];
    return axes.filter((x) => x !== face(s.a)).every((x) => a[x][0].compare(b[x][1]) <= 0 && b[x][0].compare(a[x][1]) <= 0);
  }
}

/** The box that two boxes share, if there is one. */
function common(a: Box, b: Box): Box | undefined {
  const along = (x: "x" | "y" | "z"): [Fraction, Fraction] => [
    a[x][0].compare(b[x][0]) > 0 ? a[x][0] : b[x][0],
    a[x][1].compare(b[x][1]) < 0 ? a[x][1] : b[x][1],
  ];
  const shared = { x: along("x"), y: along("y"), z: along("z") };
  return axes.every((x) => shared[x][1].compare(shared[x][0]) > 0) ? shared : undefined;
}

/** "gap is 228 mm, and must be at least 250 mm" is the reason a check gives, right to the digits written. */
function sameReason(because: string, rule: Rule, c: Checked, w: Worked): boolean {
  if (because === c.found) return true;
  const m = /^(.+) is (\S+(?: \S+)?), and must be (.+)$/.exec(because);
  const said = m && readAmount(m[2]!.split(" "));
  const s = rule.sentence;
  if (!said || s.form !== "compare" || s.a.is !== "size" || s.a.name !== m[1]) return false;
  const found = w.sizes.find((x) => x.name === m[1])!.value;
  return found.sub(said.value).abs().compare(said.within) <= 0 && c.found.endsWith(`and must be ${m[3]}`);
}

export const sayChanges = (cs: Change[]): string => cs.map((c) => `with ${c.size}: ${say(c.to.value, c.to.unit)}`).join(", ");
export const sayOverall = (w: Worked, unit: string): string =>
  (["wide", "deep", "high"] as const).map((word, i) => `${say(w.overall[axes[i]!][1].sub(w.overall[axes[i]!][0]), unit)} ${word}`).join(", ");
