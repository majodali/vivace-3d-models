// OpenCascade, through replicad. It holds a round thing as round, so it is the engine for
// what our own geometry cannot make: cylinders, rounded edges, and a ball with something cut from it.

import * as R from "replicad";
import init from "replicad-opencascadejs";
import type { Fraction } from "../fraction.ts";
import { axes, type Box, longs, type Solid, type Step } from "../solids.ts";
import type { Full, Made, NotMade, V } from "./engine.ts";

type Shape = R.Shape3D;
interface Kept { shape: Shape; made: Made; scale: number }

/** Lengths that it takes for the same are 1e-7 apart, whatever they are lengths of. So what is very small or very large is made in another size. */
const same = 1e-6;
const scaleOf = (long: number): number => (long >= 1 && long <= 1e6 ? 1 : 10 ** (2 - Math.floor(Math.log10(long))));
const longest = (...ss: Solid[]): number =>
  Math.max(...ss.flatMap((s) => s.steps.flatMap((step) => (step.do === "start" || step.do === "add" ? longs(step.form.box).map((l) => l.toNumber()) : []))));

/** In Node it finds its own file. In a page it is given what is in that file. */
export async function opencascade(wasm?: Uint8Array): Promise<Full> {
  type Kernel = Parameters<typeof R.setOC>[0];
  const start = init as unknown as (o?: { instantiateWasm(imports: WebAssembly.Imports, done: (i: WebAssembly.Instance) => void): void }) => Promise<Kernel>;
  const oc = await (!wasm ? start() : new Promise<Kernel>((good, bad) => {
    start({ instantiateWasm: (imports, done) => void WebAssembly.instantiate(wasm as BufferSource, imports).then((x) => done((x as unknown as WebAssembly.WebAssemblyInstantiatedSource).instance), bad) }).then(good, bad);
  }));
  R.setOC(oc);
  const kept = new Map<string, Kept | NotMade>();

  function make(s: Solid, scale: number): Kept | NotMade {
    const key = `${scale}|${JSON.stringify(s.steps, (_, v) => (typeof v === "bigint" ? String(v) : v))}`;
    const before = kept.get(key);
    if (before) { kept.delete(key); kept.set(key, before); return before; } // the last one used is the last to go
    const made = makeNew(s, scale);
    kept.set(key, made);
    if (kept.size > 60) {
      const [old, gone] = kept.entries().next().value!;
      kept.delete(old);
      if ("shape" in gone) gone.shape.delete();
    }
    return made;
  }
  function makeNew(s: Solid, scale: number): Kept | NotMade {
    let shape: Shape | undefined;
    for (const [i, step] of s.steps.entries()) {
      try {
        const next = step.do === "round" ? rounded(shape!, step, scale) : joined(shape, step.do, whole(step, scale));
        if (typeof next === "string") return { not: next, step: i };
        shape = next;
        if (R.measureVolume(shape) <= same * R.measureArea(shape)) return { not: "nothing", step: i };
      } catch {
        return { not: "fails", step: i };
      }
    }
    const [from, to] = shape!.boundingBox.bounds;
    return { shape: shape!, scale, made: { volume: R.measureVolume(shape!) / scale ** 3, surface: R.measureArea(shape!) / scale ** 2, box: { from: from.map((x) => x / scale) as V, to: to.map((x) => x / scale) as V }, bodies: shape!.solids.length } };
  }

  const sound = (shape: Shape): boolean => {
    const test = new oc.BRepCheck_Analyzer(shape.wrapped, true, false);
    const good = test.IsValid();
    test.delete();
    return good;
  };
  /** It can go wrong without a word, and be out by half: mostly where something round only just touches a flat side, and when it joins the
   *  faces of a ball up again to tidy them. Its own test finds that, so it is put to each step (docs/findings.md, F21). */
  function joined(shape: Shape | undefined, does: "start" | "add" | "keep" | "cut", tool: Shape): Shape | "fails" {
    if (!shape || does === "start") return tool;
    for (const simplify of [true, false]) {
      const next = (does === "add" ? shape.fuse(tool, { simplify }) : does === "cut" ? shape.cut(tool, { simplify }) : shape.intersect(tool, { simplify })) as Shape;
      if (sound(next)) return next;
      next.delete();
    }
    return "fails";
  }
  /** It throws when a rounding is too large. Of some that only just fit it says nothing, and the test finds the fault. */
  function rounded(shape: Shape, { along, edge, by }: Extract<Step, { do: "round" }>, scale: number): Shape | "edge" | "round" | "reach" | "runs" {
    const i = axes.indexOf(along);
    const [from, to] = ends(edge, scale);
    const place = (e: R.Edge, k: number): V => { const p = e.pointAt(k); return [p.x, p.y, p.z]; };
    const online = shape.edges.filter((e) => [0, 0.25, 0.5, 0.75, 1].every((k) => place(e, k).every((x, a) => a === i || Math.abs(x - from[a]!) < same)));
    const runs = (e: R.Edge): [number, number] => { const [a, b] = [place(e, 0)[i]!, place(e, 1)[i]!]; return [Math.min(a, b), Math.max(a, b)]; };
    const on = online.filter((e) => runs(e)[0] > from[i]! - same && runs(e)[1] < to[i]! + same);
    if (online.some((e) => !on.includes(e) && runs(e)[0] < to[i]! - same && runs(e)[1] > from[i]! + same)) return "runs";
    if (!on.length) return "edge";
    // it would round what goes on from the end of an edge without a corner as well, and not say so
    const goesOn = (e: R.Edge, k: number): boolean => shape.edges.some((o) => !on.some((x) => x.isSame(o)) && [0, 1].some((q) => {
      const t = o.tangentAt(q);
      return place(o, q).every((x, a) => Math.abs(x - place(e, k)[a]!) < same) && Math.abs([t.x, t.y, t.z][i]!) > 1 - 1e-6;
    }));
    if (on.some((e) => goesOn(e, 0) || goesOn(e, 1))) return "runs";
    const pieces = shape.solids.length;
    const r = by.toNumber() * scale;
    for (const e of on) {
      const found = clear(shape, i, [place(e, 0), place(e, 1)], r);
      if (found) return found;
    }
    try {
      const next = shape.fillet((e) => (on.some((o) => o.isSame(e)) ? r : 0));
      const before = R.measureVolume(shape);
      const corner = on.reduce((sum, e) => sum + runs(e)[1] - runs(e)[0], 0) * r * r * (1 - Math.PI / 4); // what is between the arc and the two sides
      const right = Math.abs(Math.abs(R.measureVolume(next) - before) - corner) < corner * 1e-3 + before * 1e-6;
      return right && sound(next) && next.solids.length === pieces ? next : "round";
    } catch {
      return "round";
    }
  }

  /** Whether the two sides that meet are whole, and nothing else stands there, for as far as a rounding goes, and end squarely. Seen along the edge there are four
   *  corners. One of them is material, and it is rounded off, or three are, and the fourth is filled up to the arc. */
  function clear(shape: Shape, i: number, [a, b]: [V, V], r: number): "edge" | "reach" | undefined {
    const [u, v] = [(i + 1) % 3, (i + 2) % 3];
    const [first, last] = [Math.min(a[i]!, b[i]!), Math.max(a[i]!, b[i]!)];
    const thin = r / 100;
    const block = (us: [number, number], vs: [number, number], along: [number, number] = [first, last]): Shape => {
      const [from, to] = [[...a], [...a]] as [V, V];
      [from[i], to[i]] = along;
      [from[u], to[u], from[v], to[v]] = [a[u]! + Math.min(...us), a[u]! + Math.max(...us), a[v]! + Math.min(...vs), a[v]! + Math.max(...vs)];
      return R.makeBox(from, to);
    };
    const near = shape.intersect(block([-r, r], [-r, r], [first - thin, last + thin])) as Shape;
    /** How much of it is material. */
    const full = (...where: Parameters<typeof block>): number => {
      const all = block(...where);
      return R.measureVolume(near.intersect(all)) / R.measureVolume(all);
    };
    const corners = ([[1, 1], [1, -1], [-1, 1], [-1, -1]] as const).map(([su, sv]) => ({ su, sv, tip: full([0, su * thin], [0, sv * thin]) }));
    const [ones, noughts] = [corners.filter((c) => c.tip > 1 - 1e-6), corners.filter((c) => c.tip < 1e-6)];
    if (ones.length + noughts.length < 4) return "reach";
    if (ones.length !== 1 && ones.length !== 3) return "edge";
    const { su, sv } = (ones.length === 1 ? ones : noughts)[0]!;
    const [corner, ...sides] = [[[0, su * r], [0, sv * r]], [[0, su * r], [0, -sv * thin]], [[0, -su * thin], [0, sv * r]]] as [number, number][][];
    const [whole, none] = [(part: number) => part > 1 - 1e-6, (part: number) => part < 1e-6];
    for (const past of [[first - thin, first], [last, last + thin]] as [number, number][]) {
      for (const [us, vs] of ones.length === 1 ? [corner!] : [corner!, ...sides]) {
        const there = full(us!, vs!, past);
        if (!whole(there) && !none(there)) return "reach";
      }
    }
    if (ones.length === 1) return whole(full(corner![0]!, corner![1]!)) ? undefined : "reach";
    return none(full(corner![0]!, corner![1]!)) && sides.every(([us, vs]) => whole(full(us!, vs!))) ? undefined : "reach";
  }

  /** Both, made in one size. */
  function two(a: Solid, b: Solid): [Shape, Shape, number] {
    const scale = scaleOf(longest(a, b));
    const [p, q] = [make(a, scale), make(b, scale)];
    if (!("shape" in p) || !("shape" in q)) throw new Error("What could not be made cannot be measured.");
    return [p.shape, q.shape, scale];
  }
  /** What both take up, if it is thicker than what the engine takes for nothing. */
  function both(a: Shape, b: Shape): Shape | undefined {
    const c = a.intersect(b) as Shape;
    const [volume, area] = [R.measureVolume(c), R.measureArea(c)];
    return volume > same * area ? c : (c.delete(), undefined);
  }

  return {
    name: "OpenCascade",
    // where one round thing crosses another, it follows the line between them only so closely
    error: { measure: 1e-6, length: 1e-7 },
    make(s) {
      const m = make(s, scaleOf(longest(s)));
      return "shape" in m ? m.made : m;
    },
    shared(a, b) {
      const [p, q, scale] = two(a, b);
      const c = both(p, q);
      return (c?.solids ?? []).map((s) => {
        const [from, to] = s.boundingBox.bounds;
        return { volume: R.measureVolume(s) / scale ** 3, box: { from: from.map((x) => x / scale) as V, to: to.map((x) => x / scale) as V } };
      });
    },
    // It is asked again with one of them moved a thousandth of a millimetre each way. What lies against the other goes into it then.
    touch(a, b, along) {
      const [p, q] = two(a, b);
      if (R.measureDistanceBetween(p, q) > same || both(p, q)) return false;
      return axes.some((x, i) => (!along || x === along) && [1, -1].some((way) => {
        const near = q.clone().translate([0, 1, 2].map((k) => (k === i ? way * 1e-3 : 0)) as V);
        const c = both(p, near);
        near.delete();
        c?.delete();
        return !!c;
      }));
    },
    apart(a, b) {
      const [p, q, scale] = two(a, b);
      return R.measureDistanceBetween(p, q) / scale;
    },
    skin(s) {
      const m = make(s, scaleOf(longest(s)));
      if (!("shape" in m)) return { corners: [], facing: [], edges: [] };
      const long = longest(s) * m.scale;
      const fine = { tolerance: long * 5e-4, angularTolerance: 0.12 };
      const { vertices, normals, triangles } = m.shape.mesh(fine);
      const { lines } = m.shape.meshEdges(fine);
      const at = (xs: number[], i: number, by = 1): V => [xs[i * 3]! / by, xs[i * 3 + 1]! / by, xs[i * 3 + 2]! / by];
      return {
        corners: triangles.map((i) => at(vertices, i, m.scale)), facing: triangles.map((i) => at(normals, i)),
        edges: Array.from({ length: lines.length / 3 }, (_, i) => at(lines, i, m.scale)),
      };
    },
  };
}

const ends = (b: Box, scale: number): [V, V] => [0, 1].map((k) => axes.map((x) => (b[x][k as 0 | 1] as Fraction).toNumber() * scale)) as [V, V];

/** A shape on its own. */
function whole({ form: { kind, box, along } }: Exclude<Step, { do: "round" }>, scale: number): Shape {
  const [from, to] = ends(box, scale);
  if (kind === "box") return R.makeBox(from, to);
  const middle = from.map((f, i) => (f + to[i]!) / 2) as V;
  if (kind === "ball") return R.makeSphere((to[0] - from[0]) / 2).translate(middle);
  const i = axes.indexOf(along!);
  const across = (i + 1) % 3;
  middle[i] = from[i]!;
  return R.makeCylinder((to[across]! - from[across]!) / 2, to[i]! - from[i]!, middle, [0, 1, 2].map((k) => (k === i ? 1 : 0)) as V);
}
