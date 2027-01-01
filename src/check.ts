// Tests what a model claims, on the positions that were worked out.

import type { Model, Named, Overall, Rounding, Rule, Shape } from "./build.ts";
import { beyondOwn, build, sayToward, shapesOf } from "./build.ts";
import { back, crossing, heading, past, type Piece, sameWay } from "./drawn.ts";
import type { At, Engine, Engines, NotMade, Round, Span } from "./engines/engine.ts";
import { own } from "./engines/own.ts";
import { Fraction } from "./fraction.ts";
import { type Angles, type Motion, motionOf, roundTurned } from "./motion.ts";
import type { Problem } from "./outline.ts";
import type { Change, Definition } from "./read.ts";
import { alongAxis, axisOf, type Compare, type Direction, opposite, type Place, sayPlace, type Sentence, type Term } from "./sentence.ts";
import { against, compareDistance, distance, greater, groups, lengthOf, longs, meeting, pieces, round, type Solid, solidOf, surface, volume, wholeBox } from "./solids.ts";
import type { Sum } from "./solve.ts";
import { type Long, type Sweep, sweepOf, type Worst } from "./sweep.ts";
import { type Unasked, unasked } from "./unasked.ts";
import { about, type Amount, readAmount, say, small } from "./units.ts";
import { along, axes, type Box, endOf, listed, type Placed, sums, valueOf, type Worked, workOut } from "./work.ts";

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
  /** How many looks it took to search all angles. And what may have been missed, in mm: an overlap no deeper than `fine`,
   *  and a least or a most that is worse by `close`. Each only if it was asked. */
  searched?: { looks: number; fine?: number; close?: number };
  /** Parts that are in more than one piece, and in how many. It is told, and nothing is made of it. */
  inPieces?: { part: string; pieces: number }[];
  /** Of each rounding that takes in several edges, how many. And where one stops at an edge that was rounded before (G23). */
  rounded?: Rounded[];
  /** What only a full engine could make, and which one did. `second` made the same, and is within so much of it, as a part of 1. */
  made?: { parts: string[]; by: string; second?: { name: string; within: number } };
  /** How many versions were tried over the ranges that sizes have, and which. */
  ranges?: { tried: number; how: string };
  volume?: Fraction;
  mass?: Fraction;
}

export interface Rounded { part: string; /** The number of the step in that part. */ step: number; text: string; at: number }

/** Does it take a full engine, or is a second one of use? So that neither is loaded for nothing. */
export function wanted(models: Definition[]): { full: boolean; second: boolean } {
  const parts = models.flatMap((m) => m.parts);
  const full = parts.some((p) => p.steps.some((s) => s.do === "round" || beyondOwn(s.shape.kind, p.steps.length)));
  return { full, second: full || parts.some((p) => p.joints.some((j) => j.hinge)) };
}

/** `second` is asked everything that is asked of the tool's own engine about turned parts, and makes what the full one makes, and has to agree. */
export function check(models: Definition[], name: string, changes: Change[] = [], engines: Engines = {}): Report {
  const { second, full } = engines;
  const { model, problems } = build(models, name, changes);
  const none = { changes, mustHold: [], expected: [], refused: [] };
  if (!model) return { name, verdict: "cannot be read", problems, ...none };
  const outcome = workOut(model);
  if (outcome.is !== "worked out") return { name, verdict: outcome.is, problems: outcome.problems, model, ...none };

  const w = outcome.worked;
  const value = valueOf(w);
  const differences = sums(model.left);
  const shapes = w.parts.flatMap((p) => p.shapes);
  const solids = new Map<string, Solid>([
    ...shapes.map((s): [string, Solid] => [s.shape.name, solidOf([{ do: "start", form: s.form }])]),
    ...w.parts.map((p): [string, Solid] => [p.part.name, p.solid]),
  ]);
  const solid = (name: string) => solids.get(name)!;

  // sizes the wrong way round, before anything is measured on them: a size by its name
  // first, since the parts that take it would only say the same again
  for (const s of w.sizes) if (!s.given && s.value.sign() <= 0) problems.push({ text: `${s.name} would be ${say(s.value, s.unit)}.`, at: s.from });
  if (!problems.length) for (const { shape, box, from } of shapes)
    for (const [long, which] of measuresOf(shape, box))
      if (long.sign() <= 0) problems.push({ text: `${shape.name} would be ${say(long, "mm")} ${which}.`, at: from });
  if (!problems.length) for (const { shape, form } of shapes) if (form.outline) problems.push(...drawing(shape, form.outline));
  if (!problems.length) for (const { shape, box } of shapes) {
    const { name, allowance } = shape;
    const long = allowance && measuresOf(shape, box).find(([, which]) => which === allowance.which)?.[0].add(allowance.from);
    if (long && long.sign() <= 0) problems.push({ text: `With its allowance, ${name} could be ${say(long, "mm")} ${allowance.which}.`, at: [allowance.at] });
  }
  if (!problems.length) for (const p of w.parts) problems.push(...making(p));
  const sized = !problems.length;
  if (sized) w.overall = round(w.parts.flatMap((p) => (p.solid.curved ? [measured(p.solid).box] : pieces(p.solid))));
  const made = sized && full ? secondly(w.parts.filter((p) => p.solid.curved)) : undefined;
  const motion = sized ? motionOf(model, w) : undefined;
  if (motion) problems.push(...motion.problems);
  const moves = !!motion && !motion.problems.length;
  let looks = 0; // at two turned parts
  const searched: NonNullable<Report["searched"]> = { looks: 0 }; // to search all angles
  let sweep: Sweep | undefined;
  type Off = { shape: string; allowance: NonNullable<Shape["allowance"]>; by: Fraction; value: ReturnType<typeof valueOf> };
  let tried: Off[] | undefined; // each allowance

  // the solver is not trusted: every relation is tried on its answer
  for (const r of model.relations) {
    if (differences(r.sentence).some((d) => !value(d).isZero())) problems.push({ text: `The tool's own answer does not meet "${r.text}". This is a fault in the tool.`, at: [r.at] });
    else if (sized && (r.sentence.form === "touches" || r.sentence.form === "touches middle") && !meet(r.sentence)) problems.push({ text: `${r.text}: ${r.sentence.form === "touches" ? "they are level, and do not meet anywhere" : "there is nothing there to touch"}.`, at: [r.at] });
  }
  if (sized) {
    const clashes = new Map<string, { text: string; at: number[]; more: number; parts: string[]; shared: Box[] }>(); // pairs from the same two lines are told together
    for (const [i, a] of w.parts.entries())
      for (const b of w.parts.slice(i + 1)) {
        const { shared, deep, volume: much } = sharing(a.solid, b.solid);
        if (!shared.length) continue;
        const at = [...new Set([a.part.at, b.part.at])];
        const told = clashes.get(at.join());
        const within = longs(round(shared)).map((l) => say(l, "mm")).join(" x ");
        const by = deep ? `${say(deep, "mm")} deep` : much ? `by ${about(much, "mm3", much.mul(outBy))}, in a space of ${within}` : `by ${within}`;
        if (told) (told.more++, told.parts.push(a.part.name, b.part.name), told.shared.push(...shared));
        else clashes.set(at.join(), { text: `${a.part.name} and ${b.part.name} overlap, ${by}`, at, more: 0, parts: [a.part.name, b.part.name], shared });
      }
    for (const { text, at, more, parts, shared } of clashes.values()) problems.push({ text: `${text}${more ? `, and ${more} more pair${more > 1 ? "s" : ""} from the same lines` : ""}.`, at, parts, shared });
  }

  const split = !sized ? [] : w.parts.map((p) => ({ part: p.part.name, pieces: measured(p.solid).bodies })).filter((p) => p.pieces > 1);
  const volumes = w.parts.map((p) => (sized ? measured(p.solid).volume : p.solid.curved ? Fraction.zero : volume(p.solid)));
  const curved = w.parts.some((p) => p.solid.curved);
  const rounded = !sized ? [] : w.parts.flatMap((p) => (p.solid.curved ? roundings(p, measured(p.solid).rounds ?? []) : []));
  const cubic = new Fraction(1n, 10n ** 9n); // mm3 in m3
  const mass = (sized || !curved) && model.parts.every((p) => p.madeOf)
    ? volumes.reduce((t, v, i) => t.add(v.mul(cubic).mul(model.parts[i]!.madeOf!.density.value)), Fraction.zero)
    : undefined;

  // before there are solids, only what is said of places can be tested
  const mustHold = model.mustHold.map((r) => tryRule(r, false));
  for (const c of mustHold) if (!c.holds && c.found !== later && c.found !== already) problems.push({ text: `${c.found}${c.because ? `, because ${c.because}` : ""}.`, at: [c.at], ...(c.parts ? { parts: c.parts } : {}) });

  // the ranges and the versions to be refused are of the model as written
  const ranges = changes.length || problems.length ? undefined : overRanges(models, name, model, engines);
  if (ranges) problems.push(...ranges.problems);

  const expected = changes.length ? [] : model.expect.map((e) => ("sentence" in e ? tryRule(e, true) : tryOverall(e)));
  return {
    name, changes, model, worked: w, unasked: unasked(model), ...(moves ? { motion: motion! } : {}), ...(looks ? { turned: { looks, ...(second ? { second: second.name } : {}) } } : {}), ...(searched.looks ? { searched } : {}), ...(made ? { made } : {}), ...(split.length ? { inPieces: split } : {}), ...(rounded.length ? { rounded } : {}), mustHold, problems, volume: volumes.reduce((a, b) => a.add(b), Fraction.zero), ...(mass ? { mass } : {}),
    ...(ranges ? { ranges: { tried: ranges.tried, how: ranges.how } } : {}),
    verdict: problems.length ? "not sound" : "sound",
    expected,
    refused: changes.length ? [] : model.refused.map((r) => {
      const text = sayChanges(r.changes);
      const tried = check(models, name, r.changes, full ? { full } : {});
      const base = { text, at: r.at, ...(r.because ? { because: r.because } : {}) };
      if (tried.verdict === "sound") return { ...base, holds: false, found: "nothing is wrong with it" };
      const reasons = [...tried.mustHold.filter((c) => !c.holds).map((c) => c.found), ...tried.problems.map((p) => p.text.replace(/\.$/, ""))];
      const same = reasons.some((found) => sameReason(r.because!, found));
      return { ...base, holds: same, found: same ? "refused, for the reason given" : `it is refused, and for another reason than the one given: ${reasons[0]}` };
    }),
  };

  function term(t: Term, overall = w.overall): { value: Fraction; unit: string; within: Fraction; name: string; rough?: Fraction } | undefined {
    if (t.is === "number") return { value: t.amount.value, unit: t.amount.unit, within: t.amount.within, name: "" };
    const is = (value: Fraction, unit: string, name: string, rough = false) => ({ value, unit, within: Fraction.zero, name, ...(rough ? { rough: value.mul(outBy) } : {}) });
    if (t.is === "mass") return mass && is(mass, "kg", "mass", curved);
    if (t.is === "volume" || t.is === "surface") return is(measured(solid(t.of))[t.is], t.is === "volume" ? "mm3" : "mm2", `${t.of}'s ${t.is}`, solid(t.of).curved);
    if (t.is === "overall") return is(longs(overall)[measures.indexOf(t.which)]!, "mm", `overall ${{ wide: "width", deep: "depth", high: "height" }[t.which]}`);
    const s = w.sizes.find((x) => x.name === t.name)!;
    return is(s.value, s.unit, s.name);
  }

  /** What it is made of, how much of it can be painted, and the box round it. */
  function measured(s: Solid): { volume: Fraction; surface: Fraction; box: Box; bodies: number; rounds?: Round[] } {
    if (!s.curved) return { volume: volume(s), surface: surface(s), box: round(pieces(s)), bodies: groups(pieces(s).map(wholeBox), (a, b) => meeting(a, b).touch).length };
    const m = needed().make(s);
    if ("not" in m) throw new Error(`${full!.name} cannot make a shape on its own.`);
    return { volume: digits(m.volume), surface: digits(m.surface), box: boxOf(m.box), bodies: m.bodies, rounds: m.rounds };
  }
  /** A length that an engine found, without the digits that only its rounding made. */
  function length(mm: number): Fraction {
    const long = Math.max(...shapes.filter((s) => !s.shape.endless).flatMap((s) => longs(s.box).map((l) => l.toNumber())));
    return cut(mm, Math.floor(Math.log10(long)) - 7);
  }
  function boxOf({ from, to }: Span): Box {
    return Object.fromEntries(axes.map((x, i) => [x, [length(from[i]!), length(to[i]!)]])) as unknown as Box;
  }
  function needed(): NonNullable<Engines["full"]> {
    if (!full) throw new Error("There is something round here, and no engine was given that can make it.");
    return full;
  }

  /** What keeps an outline from going round something: each line goes the way that it is said to, arcs are arcs, and none crosses another. */
  function drawing(shape: Shape, run: Piece[]): Problem[] {
    const wrong = (text: string, ...at: number[]): Problem[] => [{ text, at }];
    const { lines, starts } = shape.outline!;
    const plane = shape.kind === "spun" ? ["r", shape.along] : axes.filter((x) => x !== shape.along);
    const called = (i: number) => `${shape.name}'s ${lines[i]!.name}`;
    for (const [i, { go, at, arc }] of lines.entries()) {
      const p = run[i]!;
      for (const { toward } of go) {
        const k = toward === "out" || toward === "in" ? 0 : plane.indexOf(axisOf[toward]);
        const far = p.to[k]!.sub(p.from[k]!).mul(Fraction.of(toward === "out" || (toward !== "in" && endOf(toward, model!.left) === 1) ? 1 : -1));
        if (far.sign() <= 0) return wrong(`${called(i)} would go ${far.isZero() ? "nowhere" : `${say(far.abs(), "mm")} the other way`}, and is said to go ${sayToward(toward)}.`, at, shape.at);
      }
      if (arc && !p.arc) return wrong(`${called(i)} would be straight, as it sets off right toward its end or right away from it.`, at);
    }
    for (const [i, { at, arc }] of lines.entries()) {
      if (!arc?.also) continue;
      const k = lines.findIndex((l) => l.name === arc.also);
      const [mine, other] = arc.at === "start" ? [heading(run[i]!, "end"), heading(run[k]!, "start")] : [heading(run[i]!, "start"), heading(run[k]!, "end")];
      if (sameWay(mine, other)) continue;
      const [a, b] = [mine, other].map(([x, y]) => Math.atan2(y.toNumber(), x.toNumber())) as [number, number];
      const off = Math.abs(((((a - b) * 180) / Math.PI + 540) % 360) - 180);
      return wrong(`${called(i)} is tangent to ${"line" in arc.off ? arc.off.line : ""}, and so it meets ${arc.also} at an angle, of ${say(new Fraction(BigInt(Math.round(off * 1000)), 1000n), "°")}. It cannot be tangent to both and end where it does.`, at, lines[k]!.at);
    }
    if (shape.kind === "spun") for (const [i, p] of run.entries()) {
      const least = p.arc && past(p, 0, -1);
      if (p.from[0].sign() < 0 || p.to[0].sign() < 0 || (least && p.from[0].add(least.by).sign() < 0)) return wrong(`${called(i)} would go over the axis that ${shape.name} is spun round.`, lines[i]!.at);
      if (!p.arc && p.from[0].isZero() && p.to[0].isZero()) return wrong(`${called(i)} lies on the axis, so it makes no side. Leave it out${starts === "axis" ? "" : `, and say "starts on the axis"`}: an outline that starts on the axis ends there.`, lines[i]!.at);
      const here = i > 0 && p.from[0].isZero() ? i : undefined;
      if (here) return wrong(`The outline of ${shape.name} comes to the axis where ${lines[i]!.name} starts, which is before its end. It can only start and end there.`, lines[i]!.at);
    }
    for (const [i, p] of run.entries()) {
      const k = (i + 1) % run.length;
      if ((k || starts !== "axis") && sameWay(back(heading(p, "end")), heading(run[k]!, "start"))) return wrong(`${called(i)} and ${lines[k]!.name} turn right back where they meet, so the outline is as thin as nothing there.`, lines[i]!.at, lines[k]!.at);
    }
    const crossed = crossing(run, starts !== "axis");
    if (crossed) { const [a, b] = crossed.map((p) => run.indexOf(p)) as [number, number]; return wrong(`${called(a)} and ${lines[b]!.name} cross, touch or go back over each other, so the outline does not go round one thing.`, lines[a]!.at, lines[b]!.at); }
    return [];
  }

  /** What keeps a part from being made. */
  function making(p: Placed): Problem[] {
    const wrong = (text: string, ...at: number[]): Problem[] => [{ text, at }];
    const name = p.part.name;
    const steps = p.part.steps;
    for (const [i, s] of steps.entries()) {
      const step = p.solid.steps[i]!;
      if (s.do !== "round" || step.do !== "round") continue;
      const own = (n: string) => p.shapes.find((x) => x.shape.name === n)!.box;
      if (step.by.sign() <= 0) return wrong(`${name} would be rounded by ${say(step.by, "mm")}.`, s.at);
      for (const [k, { along, box: edge }] of step.edges.entries()) {
        const { a, b } = s.edges[k]!;
        const within = (box: Box) => axes.every((x) => x === along || (edge[x][0].compare(box[x][0]) >= 0 && edge[x][0].compare(box[x][1]) <= 0));
        if (!within(own(a.of)) || !within(own(b.of)) || edge[along][1].compare(edge[along][0]) <= 0) return wrong(`${sayPlace(a)} and ${sayPlace(b)} do not meet, so there is no edge there to round.`, s.at);
      }
    }
    const last = (i: number) => { const s = steps[i]!; return s.do === "round" ? "" : s.do === "keep" ? `it is kept within ${s.shape.name}` : `${s.shape.name} is cut from it`; };
    const all = shapesOf(p.part).slice(1);
    if (!p.solid.curved) return steps.every((_, i) => pieces(solidOf(p.solid.steps.slice(0, i + 1))).length) ? [] : wrong(`Nothing is left of ${name}, once ${steps.every((s, i) => !i || s.do === "cut") ? `${listed(all.map((c) => c.name))} ${all.length > 1 ? "are" : "is"} cut from it` : last(steps.findLastIndex((s) => s.do !== "round"))}.`, p.part.at, ...all.map((c) => c.at));
    const m = needed().make(p.solid);
    if (!("not" in m)) return [];
    const s = steps[m.step]!;
    const at = s.do === "round" ? s.at : s.shape.at;
    if (s.do === "round") return notRounded(p, s, m).map((text) => ({ text, at: [...new Set([at, ...(m.before ? [(steps[m.before.step] as Rounding).at] : [])])] }));
    if (m.not === "nothing") return wrong(`Nothing is left of ${name}, once ${last(m.step)}.`, p.part.at, at);
    return wrong(`${full!.name} cannot make ${name}: it fails at ${s.shape.name}.`, at);
  }

  function notRounded(p: Placed, s: Rounding, m: NotMade): string[] {
    const by = (step: number) => say((p.solid.steps[step] as { by: Fraction }).by, "mm");
    const named = m.edge === undefined ? undefined : s.edges[m.edge];
    if (!named) return [`${full!.name} cannot round ${s.said ?? theEdge(s.edges[0]!)} by ${by(m.step)}. Most often there is not room for so much.`];
    const edge = theEdge(named);
    const old = m.before && (p.part.steps[m.before.step] as Rounding).edges[m.before.edge]!;
    const other = m.other === undefined ? old : s.edges[m.other]!;
    const sides = [...new Set([named, other, old].flatMap((e) => (e ? [sayPlace(e.a), sayPlace(e.b)] : [])))];
    switch (m.not) {
      case "edge": return [`There is no edge where ${sayPlace(named.a)} meets ${sayPlace(named.b)}, once the steps before it are taken.`];
      case "again": return [`${capital(edge)} is rounded already, by ${by(m.before!.step)}.`];
      case "runs": return [`${capital(edge)} does not end where they do. It goes on along something else, and this version does not say how a rounding would end there.`];
      case "reach": return [`Rounding ${edge} by ${by(m.step)} comes to where one of these sides is not whole, or something else stands, and how it goes on there is not said. Round by less, or put the rounding before the step that is in its way.`];
      case "third": return [`Three rounded edges would meet at one corner, where ${listed(sides)} do, and they are not all rounded in one step, so it is not said how they meet. Name the three in one step. Or round one of them first, and then all the edges round the side that it ends at, as in "round ${named.a.of}'s top edges: ${by(m.step)}".`];
      case "tight": return [`${capital(theEdge(old!))} is rounded by ${by(m.before!.step)}, and a rounding of ${by(m.step)} cannot go round so tight a corner. Round ${s.said} by no more than ${by(m.before!.step)}, or that edge by ${by(m.step)} or more.`];
      case "corner": return [`Two roundings would meet where ${edge} and ${theEdge(other!)} end, and it is not said how. That is not a corner of a box, nor of a hollow like one: it is such as at the foot of a post on a plate. If the upright edge of such a post is rounded first, all the edges round its foot can be rounded after it.`];
      default: return [];
    }
  }
  /** How many edges a rounding takes in, and where one ends at an edge that was rounded before it. */
  function roundings(p: Placed, rounds: Round[]): Rounded[] {
    return rounds.flatMap(({ step, corners, creases }) => {
      const [s, by] = [p.part.steps[step] as Rounding, (p.solid.steps[step] as { by: Fraction }).by];
      const line = (text: string): Rounded => ({ part: p.part.name, step, text, at: s.at });
      const many = s.said ? [line(`${s.edges.length} edges are rounded by ${say(by, "mm")}${corners ? `, and the ${corners > 1 ? `${corners} rounded corners` : "rounded corner"} between them` : ""}: ${s.said}`)] : [];
      const stops = s.edges.flatMap((e, k) => {
        const olds = creases.filter((c) => c.edge === k).map((c) => ({ ...(p.part.steps[c.before.step] as Rounding).edges[c.before.edge]!, by: c.before.by, along: (p.solid.steps[c.before.step] as Extract<Solid["steps"][number], { do: "round" }>).edges[c.before.edge]!.along }));
        if (!olds.length) return [];
        // round the corner goes the side that the earlier edge ends at
        const side = [e.a, e.b].find((x) => axisOf[x.side] === olds[0]!.along)!;
        const could = e.a.of === e.b.of && olds.every((o) => o.by.compare(by) >= 0 && o.along === olds[0]!.along);
        return [line(`the rounding of ${theEdge(e)} ends in a crease at ${listed(olds.map(theEdge))}, rounded before it${could ? `. To go on round, round "${side.of}'s ${side.side} edges"` : ""}`)];
      });
      return [...many, ...stops];
    });
  }

  /** The second engine makes the same, and has to find as much of it. */
  function secondly(parts: Placed[]): Report["made"] {
    if (!parts.length) return undefined;
    let within = 0;
    let all = !!second;
    if (second) for (const p of parts) {
      const [m, other] = [needed().make(p.solid), second.measure(p.solid)];
      if ("not" in m) continue;
      if (!other) { all = false; continue; }
      for (const what of ["volume", "surface"] as const) {
        const off = other.error[what] + full!.error.measure * m[what];
        if (Math.abs(other[what] - m[what]) > off) problems.push({ text: `${full!.name} and ${second.name} do not agree on what ${p.part.name} is: its ${what} is ${say(digits(m[what]), what === "volume" ? "mm3" : "mm2")} by one, and ${say(digits(other[what]), what === "volume" ? "mm3" : "mm2")} by the other. One of them is wrong, so neither is to be relied on here.`, at: [p.part.at] });
        within = Math.max(within, off / m[what]);
      }
    }
    return { parts: parts.map((p) => p.part.name), by: full!.name, ...(all ? { second: { name: second!.name, within } } : {}) };
  }

  /** What two solids share, and how deep one is in the other where that is known. */
  /** `deep` for a ball in something flat, and `volume` where something is round: what is shared does not fill the box round it then. */
  function sharing(a: Solid, b: Solid): { shared: Box[]; deep?: Fraction; volume?: Fraction } {
    if (!a.curved && !b.curved) return meeting(a, b);
    const both = beside(a, b) ? needed().shared(a, b) : [];
    return { shared: both.map((s) => boxOf(s.box)), volume: digits(both.reduce((sum, s) => sum + s.volume, 0)) };
  }
  function touching(a: Solid, b: Solid, x?: (typeof axes)[number]): boolean {
    if (!a.curved && !b.curved) return meeting(a, b).touch;
    return beside(a, b) && needed().touch(a, b, x);
  }
  /** Do the boxes round them touch, or overlap? If they do not, no engine is needed to say that they are apart. */
  function beside(a: Solid, b: Solid): boolean {
    const [p, q] = [measured(a).box, measured(b).box];
    return axes.every((x) => p[x][1].compare(q[x][0]) >= 0 && q[x][1].compare(p[x][0]) >= 0);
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
    if (!sized && !["level", "apart", "beyond", "inset", "centred"].includes(r.sentence.form) && !(r.sentence.form === "compare" && [r.sentence.a, r.sentence.b].every((t) => t.is === "number" || t.is === "size"))) return { text: r.text, at: r.at, holds: false, found: later };
    if (!r.pose) return tryIt(r, rounded);
    if (!moves) return { text: r.text, at: r.at, holds: false, found: later };
    const base = { text: r.text, at: r.at, ...(r.because ? { because: r.because } : {}) };
    const { called, angle } = r.pose;
    if (!angle) return { ...base, ...(r.sentence.form === "no overlap" ? overlapping(called) : throughout(r, rounded, called)) };
    const pose = { where: `at ${called[0]} ${say(angle, "°")}`, angles: { [called[0]!]: angle } };
    if (r.sentence.form !== "no overlap") return tryIt(r, rounded, pose);
    const turns = motion!.turns(pose.angles);
    let some = false;
    const clashes = pairs().flatMap(([a, b]) => {
      if (turns(a) === turns(b)) return (some ||= sharing(solid(a), solid(b)).shared.length > 0), [];
      const deep = ask("into", a, b, turns, capital(pose.where));
      return deep ? [{ a, b, text: `${a} and ${b} overlap ${pose.where}, by ${tell(deep)}` }] : [];
    });
    return { ...base, ...clashing(clashes, some, "none do") };
  }

  function pairs(): [string, string][] {
    const all = w.parts.map((p) => p.part.name);
    return all.flatMap((a, i) => all.slice(i + 1).map((b): [string, string] => [a, b]));
  }
  type Outcome = Pick<Checked, "holds" | "found" | "parts">;
  /** `some`: two that are not moved against each other do, and it has been told. */
  function clashing(clashes: { a: string; b: string; text: string }[], some: boolean, none: string): Outcome {
    if (!clashes.length) return some ? { holds: false, found: already } : { holds: true, found: none };
    const more = clashes.length - 3;
    return { holds: false, found: `${clashes.slice(0, 3).map((c) => c.text).join("; ")}${more > 0 ? `; and so do ${more} more pairs` : ""}`, parts: clashes.flatMap((c) => [c.a, c.b]) };
  }

  /** Whether two parts overlap at any angles of these hinges, all of them together. */
  function overlapping(called: string[]): Outcome {
    let some = false;
    const clashes = pairs().flatMap(([a, b]) => {
      const worst = search().pair("deepest", a, b, called);
      if (!worst) return (some ||= sharing(solid(a), solid(b)).shared.length > 0), [];
      searched.looks += worst.looks;
      searched.fine = search().fine;
      const by = motion!.links(a, b).map((l) => l.called).filter((c) => called.includes(c));
      const deep = second ? Math.max(worst.value, compared(a, b, by, worst)) : worst.value;
      if (!deep) return worst.most === undefined ? [] : [{ a, b, text: `whether ${a} and ${b} overlap could not be settled in ${worst.looks} looks. If they do, it is by no more than ${tell(worst.most)}` }];
      const sure = worst.most === undefined;
      const how = sure ? `by ${tell(deep)} at the worst` : `by at least ${tell(deep)}`; // some of it was not looked at
      if (by.length > 1) return [{ a, b, text: `${a} and ${b} overlap ${where(worst.at)}, ${how}` }];
      const turning = by[0]!;
      const span = spanned(turning, turned(worst.at)[turning]!, (at) => own.into(at(a), at(b)) > search().fine);
      return [{ a, b, text: `${a} and ${b} overlap ${span ?? where(worst.at)}, ${how}` }];
    });
    return clashing(clashes, some, `none do, ${anywhere(called)}`);
  }
  /** The two engines, at each degree of one hinge, or at 40 angles of several, spread evenly. And at the worst, the first against the search. */
  function compared(a: string, b: string, called: string[], worst: Worst): number {
    const hinges = called.map((c) => motion!.hinges.find((h) => h.called === c)!);
    const spots: Angles[] = hinges.length < 2 ? degrees(called[0]!).map((x) => ({ [called[0]!]: x }))
      : Array.from({ length: 40 }, (_, i) => Object.fromEntries(hinges.map((h, n) => [h.called, h.from.add(h.to.sub(h.from).mul(new Fraction(BigInt((i * [23, 17, 11, 7][n % 4]! + n) % 40), 39n)))])));
    const deep = Math.max(...spots.map((angles) => ask("into", a, b, motion!.turns(angles), capital(where(angles)))));
    const there = worst.value ? own.into(...placed(a, b, turned(worst.at))) : 0;
    if (deep > (worst.most ?? worst.value) + search().close * 2 || Math.abs(there - worst.value) > search().close)
      problems.push({ text: `The search over all angles says that ${a} and ${b} overlap by ${tell(worst.value)} at the worst, and the tool's own engine finds ${tell(Math.max(deep, there))}. This is a fault in the tool.`, at: [] });
    return deep > search().fine ? deep : 0;
  }

  /** A check of a distance, or of how big the whole is, where it is nearest to failing or fails worst. */
  function throughout(r: Rule, rounded: boolean, called: string[]): Outcome {
    const s = r.sentence as Extract<Sentence, { form: "away" | "compare" }>;
    const least = s.how === "is at least" || s.how === "is more than";
    const ways = s.how === "is" ? [false, true] : [least]; // to be the same everywhere is to be so at the least and at the most
    const size = (t: Term, sign: 1 | -1): Long[] => (t.is === "overall" ? [[measures.indexOf(t.which) as 0, sign]] : []);
    const tried = ways.map((least) => {
      const sign = least ? -1 : 1;
      const worst = s.form === "away" ? search().pair(least ? "nearest" : "farthest", s.a, s.b, called) : search().overall([...size(s.a, sign), ...size(s.b, -sign as 1 | -1)], called);
      if (!worst) return { ...tryIt(r, rounded), least, short: 0, at: undefined };
      searched.looks += worst.looks;
      searched.close = search().close;
      const at = worst.at;
      return { ...tryIt(r, rounded, { where: where(at), angles: turned(at) }), least, at, short: Math.max(search().close, (worst.most ?? worst.value) - worst.value) };
    });
    const { holds, found, parts, at, short, least: low, over } = tried.find((t) => !t.holds) ?? tried[0]!;
    if (!at) return { holds, found: `${found}, ${anywhere(called)}` };
    const of = parts ? { parts } : {};
    if (!holds) {
      const span = called.length > 1 ? undefined : spanned(called[0]!, turned(at)[called[0]!]!, (_, angles) => !tryIt(r, rounded, { where: where(angles), angles }).holds);
      return { holds, found: `${where(at)}, ${found}${span ? `, and it fails ${span}` : ""}`, ...of };
    }
    // it is known to be the worst only to so much, and that may be more than there is to spare
    if (short > search().close && over !== undefined && Math.abs(over) < short) return { holds: false, found: `this could not be settled: ${where(at)}, ${found}, and it may be ${low ? "less" : "more"} by up to ${tell(short)} somewhere else`, ...of };
    return { holds, found: `${where(at)}, ${found}, which is the ${low ? "least" : "most"} ${anywhere(called)}${short > search().close ? `, to within ${tell(short)}` : ""}`, ...of };
  }

  function search(): Sweep { return (sweep ??= sweepOf(w, motion!)); }
  /** "from left angle 90.1° to 110°": where one hinge makes something so, that is so at `worst`. It is so at both of these angles, and tried at each
   *  degree between. */
  function spanned(called: string, worst: Fraction, so: (at: (n: string) => At, angles: Angles) => boolean): string | undefined {
    const is = (x: Fraction) => { const angles = { [called]: x }; const turns = motion!.turns(angles); return so((n) => ({ solid: solid(n), turn: turns(n) }), angles); };
    const tenths = (from: Fraction, to: Fraction) => Array.from({ length: 9 }, (_, i) => from.add(to.sub(from).mul(new Fraction(BigInt(i + 1), 10n))));
    let all = degrees(called);
    const next = all.findIndex((x) => x.compare(worst) >= 0);
    // it may be so only between two of the degrees
    if (all[next]!.compare(worst)) all = [...all.slice(0, next), ...tenths(all[next - 1]!, all[next]!), ...all.slice(next)];
    const yes = all.map(is);
    const [first, last] = [yes.indexOf(true), yes.lastIndexOf(true)];
    if (first < 0) return undefined;
    /** The furthest tenth on the way to where it is not so. */
    const edge = (from: Fraction, to: Fraction | undefined) => {
      if (to && to.sub(from).abs().toNumber() * 9 > all[all.length - 1]!.sub(all[0]!).toNumber() / degrees(called).length)
        for (const x of tenths(from, to)) if (is(x)) from = x; else break;
      return from;
    };
    const [from, to] = [edge(all[first]!, all[first - 1]), edge(all[last]!, all[last + 1])];
    if (!from.compare(to)) return `at ${called} ${say(from, "°")}`;
    return `${yes.slice(first, last + 1).every((y) => y) ? "from" : "now and then from"} ${called} ${say(from, "°")} to ${say(to, "°")}`;
  }
  /** Each whole degree that a hinge can be at, and its ends. Of less than 20 degrees, 21 angles. */
  function degrees(called: string): Fraction[] {
    const { from, to } = motion!.hinges.find((h) => h.called === called)!;
    const steps = Math.max(20, Math.ceil(to.sub(from).toNumber()));
    return Array.from({ length: steps + 1 }, (_, i) => {
      const each = steps === 20 ? from.add(to.sub(from).mul(new Fraction(BigInt(i), 20n))) : from.add(Fraction.of(i));
      return each.compare(to) > 0 ? to : each;
    });
  }
  function turned(at: Record<string, number>): Angles {
    return Object.fromEntries(Object.entries(at).map(([n, a]) => [n, new Fraction(BigInt(Math.round(a * 1e8)), 100_000_000n)]));
  }
  /** "at angle 2 180°, with the rest at 0°" */
  function where(at: Record<string, number> | Angles): string {
    const all = Object.entries(at).map(([n, a]): [string, Fraction] => [n, typeof a === "number" ? turned({ [n]: a })[n]! : a]);
    const some = all.filter(([, a]) => !a.isZero());
    if (all.length < 2 || some.length === all.length) return `at ${listed(all.map(([n, a]) => `${n} ${say(a, "°")}`))}`;
    return some.length ? `at ${listed(some.map(([n, a]) => `${n} ${say(a, "°")}`))}, with ${all.length - some.length > 1 ? "the rest" : all.find(([, a]) => a.isZero())![0]} at 0°` : `with ${all.length > 2 ? "all" : "both"} at 0°`;
  }
  function anywhere(called: string[]): string {
    const each = called.map((c) => { const h = motion!.hinges.find((x) => x.called === c)!; return `from ${say(h.from, "°")} to ${say(h.to, "°")}`; });
    return called.length > 1 ? `with ${listed(called.map((c, i) => `${c} anywhere ${each[i]}`))}` : `at any angle ${each[0]}`;
  }
  function placed(a: string, b: string, angles: Angles): [At, At] {
    const turns = motion!.turns(angles);
    return [a, b].map((n) => ({ solid: solid(n), turn: turns(n) })) as [At, At];
  }
  /** A depth or a distance that is not exact. */
  function tell(mm: number): string {
    if (mm > 0 && mm < 0.0005) return `about ${small(mm)}`; // and not 0 mm
    return say(new Fraction(BigInt(Math.round(mm * 1e6)), 1000000n), "mm");
  }

  /** `rounded`: right to the digits written, as under "expect:". */
  function tryIt(r: Rule, rounded: boolean, pose?: { where: string; angles: Angles }): Checked & { over?: number } {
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
    const least = atWorst(r);
    /** In the unit the author wrote, unless digits would be lost by it. */
    const tell = (value: Fraction, own = "mm", rough?: Fraction): string => {
      const unit = (limit && !limit.name && limit.unit) || own;
      if (rough) return about(value, unit, rough);
      return say(value, /^about/.test(say(value, unit)) ? own : unit);
    };

    switch (s.form) {
      case "compare": {
        const a = term(s.a, overall);
        if (!a || !limit) return done(false, !sized ? later : `there is no mass, as ${model!.parts.find((p) => !p.madeOf)!.name} is not made of anything`);
        const holds = holding(s.how, a.value.compare(limit.value), a.value.sub(limit.value).abs().compare(within) <= 0);
        const rough = a.rough ?? limit.rough;
        if (rough && s.how !== "is" && a.value.sub(limit.value).abs().compare(rough) <= 0) return done(false, `this could not be settled: ${a.name || "it"} is ${tell(a.value, a.unit, rough)}, which may be out by more than there is between that and ${say(limit.value, limit.unit)}`);
        return { ...done(holds, `${a.name || "it"} is ${tell(a.value, a.unit, a.rough)}${holds ? "" : asked(s.how)}`), over: a.value.sub(limit.value).toNumber() };
      }
      case "long": {
        const all = (s.of ? [s.of] : w.parts.map((p) => p.part.name)).map((name) => {
          const three = longs(measured(solid(name)).box);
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
          return { ...done(holds, `${s.a} is ${tell(by)} from ${s.b}${holds ? "" : asked(s.how)}`, holds ? undefined : [s.a, s.b]), over: by.sub(limit!.value).toNumber() };
        }
        if (solid(s.a).curved || solid(s.b).curved) {
          const by = length(needed().apart(solid(s.a), solid(s.b)));
          const holds = holding(s.how, by.compare(limit!.value), by.sub(limit!.value).abs().compare(within) <= 0);
          return done(holds, `${s.a} is ${tell(by)} from ${s.b}${holds ? "" : asked(s.how)}`, holds ? undefined : [s.a, s.b]);
        }
        const d = distance(solid(s.a), solid(s.b));
        const near = compareDistance(d, limit!.value.sub(within)) >= 0 && compareDistance(d, limit!.value.add(within)) <= 0;
        const holds = holding(s.how, compareDistance(d, limit!.value), near);
        return done(holds, `${s.a} is ${tell(lengthOf(d))} from ${s.b}${holds ? "" : asked(s.how)}`, holds ? undefined : [s.a, s.b]);
      }
      case "beyond": {
        const { by, at } = least(along(s.a, s.direction, s.b, model!.left));
        return done(by.sign() > 0, `${way(s.a, by, s.direction, s.b)}${at}${by.sign() > 0 ? "" : `, and must be ${s.direction} it`}`);
      }
      case "apart": {
        const { by, at } = least(along(s.a, s.direction, s.b, model!.left));
        const holds = holding(s.how, by.compare(limit!.value), by.sub(limit!.value).abs().compare(within) <= 0);
        return done(holds, `${way(s.a, by, s.direction, s.b, tell)}${at}${holds ? "" : `${asked(s.how)} ${s.direction} it`}`);
      }
      case "inset": {
        const all = s.pairs.map(([a, b]) => {
          // inside a right is to the left of it
          const [inward] = (Object.keys(opposite) as Direction[]).filter((d) => sideOf[d] === b.side);
          const d = s.which === "outside" ? inward! : opposite[inward!];
          return { a, b, ...least(along(a, d, b, model!.left)) };
        });
        const bad = all.find(({ by }) => !holding(s.how, by.compare(limit!.value), by.sub(limit!.value).abs().compare(within) <= 0));
        const say1 = ({ a, b, by, at }: (typeof all)[number]) => `${sayPlace(a)} is ${tell(by.abs())} ${by.sign() < 0 ? { inside: "outside", outside: "inside" }[s.which] : s.which} ${sayPlace(b)}${at}`;
        const nearest = all.reduce((a, b) => (b.by.compare(a.by) < 0 === (s.how !== "is at most" && s.how !== "is less than") ? b : a));
        return bad ? done(false, `${say1(bad)}${asked(s.how)} ${s.which} it`) : done(true, all.length < 2 ? say1(all[0]!) : r.allowance ? say1(nearest) : "it is so");
      }
      case "no overlap": {
        const some = w.parts.some((a, i) => w.parts.slice(i + 1).some((b) => sharing(a.solid, b.solid).shared.length));
        return done(!some, some ? already : "none do");
      }
      case "no float": {
        const bound = (p: Placed) => !model!.mayFloat.includes(p.part.name);
        // the structure as a whole is the group with the most parts that have to be in it
        const all = groups(w.parts, (a: Placed, b: Placed) => a.part.joint?.to === b.part.name || b.part.joint?.to === a.part.name || touching(a.solid, b.solid));
        const main = all.reduce((a, b) => (b.filter(bound).length > a.filter(bound).length ? b : a));
        const loose = w.parts.filter((p) => bound(p) && !main.includes(p)).map((p) => p.part.name);
        const to = main.map((p) => p.part.name);
        return done(!loose.length, loose.length ? `${listed(loose)} float${loose.length > 1 ? "" : "s"}: nothing links ${loose.length > 1 ? "them" : "it"} to ${listed(to)}` : "none do", loose.length ? loose : undefined);
      }
      case "meets": throw new Error("Which edge is meant is no check.");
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

  /** `value`, or with an allowance the one that is worst for the check, and what that is with. */
  function atWorst(r: Rule): (s: Sum) => { by: Fraction; at: string } {
    if (!r.allowance) return (s) => ({ by: value(s), at: "" });
    const s = r.sentence;
    const how = "how" in s ? s.how : "is at least";
    const limit = "how" in s && "by" in s ? term(s.by)!.value : Fraction.zero;
    return (sum) => {
      const now = value(sum);
      // each place moves evenly with each size, so the least and the most are with every one of them at an end
      const ends = (low: boolean) => offs().reduce(({ by, at }, { shape, allowance: { from, to, which }, by: tried, value: then }) => {
        const each = then(sum).sub(now).div(tried);
        if (each.isZero()) return { by, at };
        const off = (each.sign() > 0) === low ? from : to;
        return { by: by.add(each.mul(off)), at: off.isZero() ? at : [...at, `${shape} ${changedBy(off, which)}`] };
      }, { by: now, at: [] as string[] });
      const [low, high] = [ends(true), ends(false)];
      const worst = how === "is at least" || how === "is more than" ? low : how !== "is" ? high : low.by.sub(limit).abs().compare(high.by.sub(limit).abs()) >= 0 ? low : high;
      return { by: worst.by, at: worst.at.length ? `, with ${listed(worst.at)}` : "" };
    };
  }
  /** Each allowance, with all the places as they are when it is taken up to one end. */
  function offs(): Off[] {
    return (tried ??= model!.parts.flatMap(shapesOf).flatMap((s): Off[] => {
      if (!s.allowance) return [];
      const by = s.allowance.to.isZero() ? s.allowance.from : s.allowance.to;
      const o = workOut(model!, { shape: s.name, which: s.allowance.which, by });
      if (o.is === "worked out") {
        // how far an arc bulges, and which line goes furthest, do not change evenly as its lines do
        const drawn = (all: Placed[]) => all.flatMap((p) => p.shapes.map((x) => ({ of: x.shape, far: (x.form.outline ?? []).flatMap((l) => [0, 1].map((i) => l.to[i]!.sub(l.from[i]!))) })));
        const then = drawn(o.worked.parts);
        const changed = drawn(w.parts).find((x, i) => x.far.some((d, k) => d.compare(then[i]!.far[k]!) !== 0));
        if (!changed) return [{ shape: s.name, allowance: s.allowance, by, value: valueOf(o.worked) }];
        problems.push({ text: `With ${s.name} ${changedBy(by, s.allowance.which)}, the lines of ${changed.of.name} go further or less far. This version tries allowances only where every outline stays as it is drawn.`, at: [s.allowance.at, changed.of.at] });
        return [];
      }
      problems.push({ text: `If ${s.name} is ${changedBy(by, s.allowance.which)}, as its allowance lets it be, these cannot all be so.`, at: [...new Set([s.allowance.at, ...o.problems.flatMap((p) => p.at)])] });
      return [];
    }));
  }

  function way(a: Place, by: Fraction, d: Direction, b: Place, tell = (v: Fraction) => say(v, "mm")): string {
    return by.isZero() ? `${sayPlace(a)} is level with ${sayPlace(b)}` : `${sayPlace(a)} is ${tell(by.abs())} ${by.sign() < 0 ? opposite[d] : d} ${sayPlace(b)}`;
  }

  function tryOverall(o: Overall): Checked {
    const said = [o.wide, o.deep, o.high].map((t) => term(t)!);
    if (o.pose && !moves) return { text: o.text, at: o.at, holds: false, found: later };
    const box = (angles: Angles) => { const turns = motion!.turns(angles); return roundTurned(w.parts.map((p) => ({ solid: p.solid, turn: turns(p.part.name) }))); };
    const { called, angle } = o.pose ?? {};
    const spots = !called ? [{ at: "", box: w.overall }] : angle ? [{ at: "", box: box({ [called[0]!]: angle }) }]
      : ([0, 1, 2] as const).flatMap((axis) => ([1, -1] as const).map((sign) => { const x = search().overall([[axis, sign]], called); searched.looks += x.looks; searched.close = search().close; return { at: ` ${where(x.at)}`, box: box(turned(x.at)) }; }));
    const bad = spots.find((b) => !longs(b.box).every((l, i) => l.sub(said[i]!.value).abs().compare(said[i]!.within) <= 0));
    const told = bad ?? spots[0]!;
    return { text: o.text, at: o.at, holds: !bad, found: `it is ${sayBox(told.box, said[0]!.unit)}${told.at}` };
  }

  /** Is there something of each where they are to touch? */
  function meet(s: Extract<Sentence, { form: "touches" | "touches middle" }>): boolean {
    const names = [s.form === "touches" ? s.a.of : s.a, s.b.of] as const;
    const owner = (n: string) => w.parts.find((p) => p.part.name === n || p.shapes.some((c) => c.shape.name === n))!;
    // a shape touches with what the part is there, so what stands in a cut touches the part that it is cut from. Two of one part are taken as they are
    const [a, b] = owner(names[0]) === owner(names[1]) ? names.map(solid) as [Solid, Solid] : names.map((n) => owner(n).solid) as [Solid, Solid];
    const axis = axisOf[s.b.side];
    if (a.curved || b.curved) return touching(a, b, axis) || sharing(a, b).shared.length > 0;
    return a.ball || b.ball ? touching(a, b) : against(a, b, axis, solid(s.b.of).box[axis][endOf(s.b.side, model!.left)]);
  }
}

/** Volumes and surfaces of what an engine made may be out by this part of them. */
const outBy = new Fraction(1n, 1_000_000n);
/** To the nearest whole of a power of ten. */
const cut = (x: number, power: number): Fraction =>
  power < 0 ? new Fraction(BigInt(Math.round(x * 10 ** -power)), 10n ** BigInt(-power)) : new Fraction(BigInt(Math.round(x / 10 ** power)) * 10n ** BigInt(power));
const digits = (x: number): Fraction => (x ? cut(x, Math.floor(Math.log10(Math.abs(x))) - 9) : Fraction.zero);

const measures = ["wide", "deep", "high"] as const;
/** How big a shape is, with the word for each way. */
export function measuresOf(s: Shape, box: Box): [Fraction, string][] {
  const [x, y, z] = longs(box) as [Fraction, Fraction, Fraction];
  if (s.kind === "box" || s.kind === "pushed") return ([[x, "wide", "x"], [y, "deep", "y"], [z, "high", "z"]] as const).flatMap(([l, which, a]) => (s.endless && a === s.along ? [] : [[l, which] as [Fraction, string]]));
  const across: [Fraction, string] = [s.along === "x" ? y : x, "across"];
  return s.kind === "ball" || s.endless ? [across] : [across, [{ x, y, z }[s.along!], s.along === "z" ? "high" : "long"]];
}
/** "6.6 mm across, endless, standing" */
export const sayShape = (s: Shape, box: Box, unit = "mm"): string =>
  [...(s.outline ? [`an outline ${s.kind === "spun" ? "spun round" : `pushed ${s.along === "z" ? "up" : alongAxis[s.along!]}`}`] : []), ...measuresOf(s, box).map(([l, which]) => `${say(l, unit)} ${which}`), ...(s.endless ? ["endless"] : []), ...(s.along && s.kind !== "pushed" ? [{ x: "lying left to right", y: "lying front to back", z: "standing" }[s.along]] : [])].join(", ");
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
function overRanges(models: Definition[], name: string, model: Model, { full }: Engines): { tried: number; how: string; problems: Problem[] } | undefined {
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
    const r = check(models, name, v, full ? { full } : {});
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
const theEdge = ({ a, b }: Named): string => `the edge where ${sayPlace(a)} meets ${sayPlace(b)}`;
export const sayChanges = (cs: Change[]): string => cs.map((c) => `with ${c.size}: ${say(c.to.value, c.to.unit)}`).join(", ");
export const sayOverall = (w: Worked, unit: string): string => sayBox(w.overall, unit);
export const sayBox = (b: Box, unit: string): string => longs(b).map((l, i) => `${say(l, unit)} ${measures[i]}`).join(", ");
/** "0.2 mm wider", "0.1 mm less across". */
const changedBy = (by: Fraction, which: string): string => {
  const more = ({ wide: "wider", deep: "deeper", high: "higher", long: "longer" } as Record<string, string>)[which];
  return `${say(by.abs(), "mm")} ${by.sign() > 0 ? more ?? `more ${which}` : `less ${which}`}`;
};
