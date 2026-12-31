// Which roundings meet, and where (G23). It works from the steps alone, so both engines
// go by the same rules, and each makes the shape its own way.

import type { Fraction } from "./fraction.ts";
import type { Axis } from "./sentence.ts";
import { axes, type Edge, type Solid, solidOf, type Step } from "./solids.ts";

type Rounding = Extract<Step, { do: "round" }>;
/** An edge that an earlier step rounded. */
export interface Before { step: number; edge: number; by: Fraction }
export type Three<T> = [T, T, T];

/** A corner where edges end that are rounded, now or earlier. */
export interface Meeting {
  at: Three<Fraction>;
  /** From the corner, which way the edges go along x, y and z. */
  into: Three<1 | -1>;
  /** Those of this step, by their number in it. */
  now: number[];
  before: Before[];
  /** This step goes all the way round a side, and this is the direction that the side faces along. The earlier edge runs that way. */
  round?: Axis;
}

const same = (a: Three<Fraction>, b: Three<Fraction>): boolean => a.every((x, i) => x.compare(b[i]!) === 0);
const endsOf = ({ along, box }: Edge): { at: Three<Fraction>; into: 1 | -1 }[] =>
  ([0, 1] as const).map((k) => ({ at: axes.map((x) => box[x][x === along ? k : 0]) as Three<Fraction>, into: k ? -1 : 1 }));

function earlier(steps: Step[], now: number): (Before & { is: Edge })[] {
  return steps.slice(0, now).flatMap((s, step) => (s.do === "round" ? s.edges.map((is, edge) => ({ step, edge, by: s.by, is })) : []));
}

/** The first edge of this step that has been rounded before. */
export function again(steps: Step[], now: number): { edge: number; before: Before } | undefined {
  const before = earlier(steps, now);
  for (const [edge, e] of (steps[now] as Rounding).edges.entries()) {
    const old = before.find(({ is }) => is.along === e.along && axes.every((x) => (x === e.along ? is.box[x][0].compare(e.box[x][1]) < 0 && e.box[x][0].compare(is.box[x][1]) < 0 : is.box[x][0].compare(e.box[x][0]) === 0)));
    if (old) return { edge, before: old };
  }
  return undefined;
}

/** Each corner where an edge of this step meets another that is rounded, in this step or before it. */
export function meetings(steps: Step[], now: number): Meeting[] {
  const { edges } = steps[now] as Rounding;
  const before = earlier(steps, now);
  const found: Meeting[] = [];
  for (const { at } of edges.flatMap(endsOf)) {
    if (found.some((m) => same(m.at, at))) continue;
    const into: Three<1 | -1> = [1, 1, 1];
    const here = (e: Edge): boolean => {
      const end = endsOf(e).find((x) => same(x.at, at));
      if (end) into[axes.indexOf(e.along)] = end.into;
      return !!end;
    };
    const mine = edges.flatMap((e, i) => (here(e) ? [i] : []));
    const others = before.filter((b) => here(b.is));
    if (mine.length + others.length < 2) continue;
    // along the direction in which only one of them goes, the side does not say
    const all = [...mine.map((i) => edges[i]!), ...others.map((o) => o.is)];
    for (const [i, x] of axes.entries()) if (!all.some((e) => e.along === x)) into[i] = 1;
    const [one] = others;
    const round = one && others.length === 1 && mine.length === 2 && mine.every((i) => edges[i]!.round?.includes(one.is.along)) ? one.is.along : undefined;
    found.push({ at, into, now: mine, before: others.map(({ step, edge, by }) => ({ step, edge, by })), ...(round ? { round } : {}) });
  }
  return found;
}

export type Way =
  /** Two edges. What one takes away and what the other does run into each other. Nothing more is to be done. */
  | "crease"
  /** All three edges of a corner, in one step. The corner is what a ball leaves. */
  | "ball"
  /** All the way round a side, and on round an edge that was rounded before: within that round corner, or outside it. */
  | "within" | "outside"
  /** The third edge of a corner, in a step of its own. */
  | "third"
  /** The corner was rounded by less than this. */
  | "tight"
  /** Not the corner of a box, nor of a hollow like a box, so more would have to be said. */
  | "corner"
  /** Not a corner by now. */
  | "none";

/** `octants`: of the eight parts of the space round the corner, how many are material when neither this step nor the earlier edges have been rounded.
 *  `reach`: how many of the edges still go up to it. */
export function wayOf(m: Meeting, by: Fraction, octants: number, reach: number): Way {
  if (reach < 2) return "none";
  const plain = octants === 1 || octants === 7;
  if (m.round) return plain ? (by.compare(m.before[0]!.by) <= 0 ? "within" : "tight") : octants === 3 || octants === 5 ? "outside" : "corner";
  if (!plain) return "corner";
  const all = m.now.length + m.before.length;
  return all === 2 ? "crease" : m.before.length ? "third" : "ball";
}

/** The steps up to this one, without the edges that some meetings are with. A later step that met one of those, as where it went on round it, goes as well. */
export function without(steps: Step[], now: number, which: Meeting[]): Solid {
  const gone = which.flatMap((m) => m.before) as Pick<Before, "step" | "edge">[];
  const isGone = (step: number, edge: number): boolean => gone.some((g) => g.step === step && g.edge === edge);
  return solidOf(steps.slice(0, now).flatMap((s, step): Step[] => {
    if (s.do !== "round") return [s];
    if (gone.length && meetings(steps, step).some((m) => m.before.some((b) => isGone(b.step, b.edge)))) gone.push(...s.edges.map((_, edge) => ({ step, edge })));
    const edges = s.edges.filter((_, edge) => !isGone(step, edge));
    return edges.length ? [{ ...s, edges }] : [];
  }));
}

/** How much two arcs take away twice, where they meet over a sharp edge. */
export function twice(a: number, b: number): number {
  const deep = Math.min(a, b);
  const far = (r: number, u: number) => r - Math.sqrt(r * r - (r - u) ** 2);
  const n = 2000; // steps that are finer toward the side, where the arc is steep
  let sum = 0;
  for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; const u = deep * t * t; sum += far(a, u) * far(b, u) * 2 * deep * t; }
  return sum / n;
}
