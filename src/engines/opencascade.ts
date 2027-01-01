// OpenCascade, through replicad. It holds a round thing as round, so it is the engine for
// what our own geometry cannot make: cylinders, outlines, rounded edges, and a ball with something cut from it.

import * as R from "replicad";
import init from "replicad-opencascadejs";
import { at, seen } from "../drawn.ts";
import type { Fraction } from "../fraction.ts";
import { again, type Meeting, meetings, twice, wayOf, without } from "../rounding.ts";
import { axes, type Box, longs, type Solid, type Step } from "../solids.ts";
import type { Full, Made, NotMade, Round, V } from "./engine.ts";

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
  // Left to itself it looks at a side in few places, and where two round things cross that was out by up to 27 parts in a million. Asked for `fine`, it looks again in
  // more, and stops too soon: asked for 1e-6 it was out by 66 in a million, and asked for this by less than one in a thousand million.
  const fine = 1e-12;
  const measured = (by: (all: InstanceType<Kernel["GProp_GProps"]>) => void): number => { const all = new oc.GProp_GProps(); by(all); const much = all.Mass(); all.delete(); return much; };
  const volumeOf = (shape: R.AnyShape): number => measured((all) => oc.BRepGProp.VolumeProperties(shape.wrapped, all, fine, false, false));
  const areaOf = (shape: R.AnyShape): number => measured((all) => oc.BRepGProp.SurfaceProperties(shape.wrapped, all, fine, false));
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
    const rounds: Round[] = [];
    for (const [i, step] of s.steps.entries()) {
      try {
        if (step.do === "round") {
          const next = rounded(shape!, s.steps, i, scale);
          if ("not" in next) return { ...next, step: i };
          shape = next.shape;
          rounds.push(next.round);
        } else {
          const next = joined(shape, step.do, whole(step, scale));
          if (next === "fails") return { not: next, step: i };
          shape = next;
        }
        if (volumeOf(shape) <= same * areaOf(shape)) return { not: "nothing", step: i };
      } catch {
        return { not: "fails", step: i };
      }
    }
    const [from, to] = shape!.boundingBox.bounds;
    return { shape: shape!, scale, made: { volume: volumeOf(shape!) / scale ** 3, surface: areaOf(shape!) / scale ** 2, box: { from: from.map((x) => x / scale) as V, to: to.map((x) => x / scale) as V }, bodies: shape!.solids.length, rounds } };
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
  interface Seen { e: R.Edge; ends: [V, V]; middle: V }
  const seen = (shape: Shape): Seen[] => shape.edges.map((e) => { const [a, m, b] = [0, 0.5, 1].map((k) => { const p = e.pointAt(k); return [p.x, p.y, p.z] as V; }) as [V, V, V]; return { e, ends: [a, b], middle: m }; });
  const near = (a: V, b: V): boolean => a.every((x, i) => Math.abs(x - b[i]!) < same);

  /** The straight edges of this step, and the corners where they meet each other or earlier ones (rounding.ts). What is there is looked at before
   *  anything is rounded. The engine throws when a rounding is too large. Of some that only just fit it says nothing, and the test finds the fault. */
  function rounded(shape: Shape, steps: Step[], now: number, scale: number): { shape: Shape; round: Round } | Omit<NotMade, "step"> {
    const { edges, by } = steps[now] as Extract<Step, { do: "round" }>;
    const r = by.toNumber() * scale;
    const old = again(steps, now);
    if (old) return { not: "again", ...old };
    const all = meetings(steps, now).map((m) => ({ ...m, p: m.at.map((x) => x.toNumber() * scale) as V }));
    /** The shape as it would be if these had not been rounded before. */
    const but = (which: Meeting[]): Shape => {
      if (!which.some((m) => m.before.length)) return shape;
      const made = make(without(steps, now, which), scale);
      if (!("shape" in made)) throw new Error("Without an earlier rounding it cannot be made.");
      return made.shape;
    };
    const lines = edges.map((e) => ({ i: axes.indexOf(e.along), span: ends(e.box, scale) }));
    /** What there is of an edge, and whether it goes past what was named. */
    const piecesOf = ({ i, span: [from, to] }: { i: number; span: [V, V] }, es: Seen[]) => {
      const on = es.filter((s) => [...s.ends, s.middle].every((p) => p.every((x, a) => a === i || Math.abs(x - from[a]!) < same)))
        .map((s) => ({ ...s, ends: [...s.ends].sort((a, b) => a[i]! - b[i]!) as [V, V] })).filter((s) => s.ends[0][i]! < to[i]! - same && s.ends[1][i]! > from[i]! + same);
      return { i, on, past: on.some((s) => s.ends[0][i]! < from[i]! - same || s.ends[1][i]! > to[i]! + same) };
    };

    const sharp = but(all);
    const inSharp = all.length ? seen(sharp) : [];
    const met = all.map((m) => {
      const those = [...m.now.map((k) => lines[k]!), ...m.before.map((b) => { const e = (steps[b.step] as Extract<Step, { do: "round" }>).edges[b.edge]!; return { i: axes.indexOf(e.along), span: ends(e.box, scale) }; })];
      const reach = those.filter((l) => piecesOf(l, inSharp).on.some((s) => s.ends.some((p) => near(p, m.p)))).length;
      return { ...m, way: wayOf(m, by, reach < 2 ? 0 : octants(sharp, m.p, r / 100), reach) };
    });
    for (const { way, now: [edge, other], before: [before] } of met)
      if (way === "third" || way === "tight" || way === "corner") return { not: way, edge: edge!, ...(other !== undefined ? { other } : {}), ...(before ? { before } : {}) };

    const creases = met.filter((m) => m.way === "crease" && m.before.length);
    const rings = met.filter((m) => m.way === "within" || m.way === "outside").map((m) => ({ ...m, r: m.before[0]!.by.toNumber() * scale }));
    if (creases.length && rings.length) return { not: "corner", edge: creases[0]!.now[0]!, before: creases[0]!.before[0]! };
    const base = but(creases);
    const there = base === sharp && all.length ? inSharp : seen(base);
    const arcs: Seen[] = [];
    for (const m of rings) {
      const w = axes.indexOf(m.round!);
      const middle = m.p.map((x, i) => (i === w ? x : x + m.r * m.into[i]!)) as V;
      const arc = there.find((s) => [...s.ends, s.middle].every((p) => Math.abs(p[w]! - m.p[w]!) < same && Math.abs(Math.hypot(...p.map((x, i) => (i === w ? 0 : x - middle[i]!))) - m.r) < same && p.every((x, i) => i === w || (x - middle[i]!) * m.into[i]! < same)));
      if (!arc) return { not: "reach", edge: m.now[0]! };
      arcs.push(arc);
      const [least, most] = m.way === "within" ? [m.r - r, m.r] : [m.r, m.r + r];
      const up = [0, 1, 2].map((i) => (i === w ? m.into[w]! : 0)) as V;
      const corner = R.makeBox(middle.map((x, i) => (i === w ? m.p[w]! + Math.min(0, r * m.into[w]!) : Math.min(x, x - most * m.into[i]!))) as V, middle.map((x, i) => (i === w ? m.p[w]! + Math.max(0, r * m.into[w]!) : Math.max(x, x - most * m.into[i]!))) as V);
      let ring = corner.intersect(R.makeCylinder(most, r, middle, up)) as Shape;
      if (least > same) ring = ring.cut(R.makeCylinder(least, r, middle, up));
      const part = volumeOf(base.intersect(ring)) / volumeOf(ring);
      if (part > 1e-5 && part < 1 - 1e-5) return { not: "reach", edge: m.now[0]! };
    }

    const goes: { piece: Seen; outer: boolean; past: () => Shape }[] = [];
    let change = 0; // in volume, as it should be
    const flat = r * r * (1 - Math.PI / 4); // between an arc and its two sides
    const every = lines.map((l) => piecesOf(l, there));
    const named = every.flatMap((l) => l.on.map((s) => s.e));
    for (const [edge, { i, on, past }] of every.entries()) {
      if (past) return { not: "runs", edge };
      if (!on.length) return { not: "edge", edge };
      for (const piece of on) {
        // it would round what goes on from the end of an edge without a corner as well, and not say so
        const rung = piece.ends.map((p) => arcs.some((a) => a.ends.some((q) => near(p, q)))) as [boolean, boolean];
        const on = there.some((o) => !named.some((x) => x.isSame(o.e)) && !arcs.includes(o) && o.ends.some((q, k) => {
          if (!piece.ends.some((p) => near(p, q))) return false;
          const p = o.e.pointAt(0);
          const t = o.e.tangentAt(near([p.x, p.y, p.z], o.ends[k]!) ? 0 : 1);
          return Math.abs([t.x, t.y, t.z][i]!) > 1 - 1e-6;
        }));
        if (on) return { not: "runs", edge };
        const found = clear(base, i, piece.ends, r, rung);
        if (typeof found === "string") return { not: found, edge };
        goes.push({ piece, ...found });
        change += (found.outer ? -1 : 1) * flat * (piece.ends[1][i]! - piece.ends[0][i]!);
      }
    }
    const outerAt = (...ps: V[]): boolean => !!goes.find((g) => g.piece.ends.some((p) => ps.some((q) => near(p, q))))?.outer;
    for (const m of met) {
      const outer = outerAt(m.p);
      if (m.way === "crease") change += (outer ? 1 : -1) * twice(r, m.before.length ? m.before[0]!.by.toNumber() * scale : r);
      if (m.way === "ball") change += (outer ? 1 : -1) * (2 - (7 * Math.PI) / 12) * r ** 3;
    }
    const inward = (10 - 3 * Math.PI) / (12 - 3 * Math.PI); // from the two sides, how far in the middle of that corner is, of the radius
    for (const [k, m] of rings.entries()) change += (outerAt(...arcs[k]!.ends) ? -1 : 1) * (Math.PI / 2) * (m.way === "within" ? m.r - inward * r : m.r + inward * r) * flat;

    try {
      // where it meets an earlier one, the engine would go on along that. So what is outside each arc is taken away or added by itself
      let next = shape;
      if (creases.length) for (const g of goes) {
        const to = joined(next, g.outer ? "cut" : "add", g.past());
        if (to === "fails") return { not: "round" };
        next = to;
      } else next = shape.fillet((e) => (named.some((o) => o.isSame(e)) || arcs.some((a) => a.e.isSame(e)) ? r : 0));
      for (const m of creases.length ? met.filter((m) => m.way === "ball") : []) {
        const far = m.p.map((x, i) => x + r * m.into[i]!) as V;
        const to = joined(next, outerAt(m.p) ? "cut" : "add", R.makeBox(m.p.map((x, i) => Math.min(x, far[i]!)) as V, m.p.map((x, i) => Math.max(x, far[i]!)) as V).cut(R.makeSphere(r).translate(far)));
        if (to === "fails") return { not: "round" };
        next = to;
      }
      const before = volumeOf(shape);
      const right = Math.abs(volumeOf(next) - before - change) < Math.abs(change) * 1e-3 + before * 1e-6;
      if (!right || !sound(next) || next.solids.length !== shape.solids.length) return { not: "round" };
      return { shape: next, round: { step: now, corners: rings.length, creases: creases.map((m) => ({ edge: m.now[0]!, before: m.before[0]! })) } };
    } catch {
      return { not: "round" };
    }
  }

  /** How many of the eight parts of the space round a point are material. Not a number if one of them is only partly. */
  function octants(shape: Shape, at: V, thin: number): number {
    const here = shape.intersect(R.makeBox(at.map((x) => x - thin) as V, at.map((x) => x + thin) as V)) as Shape;
    const quick = filled(here, at, [thin, thin, thin]);
    if (quick) return quick.parts;
    let full = 0;
    for (let k = 0; k < 8; k++) {
      const to = at.map((x, i) => x + (k & (1 << i) ? thin : -thin)) as V;
      const part = volumeOf(here.intersect(R.makeBox(at.map((x, i) => Math.min(x, to[i]!)) as V, at.map((x, i) => Math.max(x, to[i]!)) as V))) / thin ** 3;
      if (part > 1 - 1e-6) full++;
      else if (part > 1e-6) return NaN;
    }
    return full;
  }

  /** If what is there is one of the four or eight equal parts round a point, or all but one, which is asked at once by where its middle is. `half`: how far it
   *  goes from that point, and nothing in the direction in which it is not parted. */
  function filled(here: Shape, at: V, half: V): { parts: number; into: number[] } | undefined {
    const parted = half.map((h) => h > 0);
    const n = 2 ** parted.filter(Boolean).length;
    if (here.isNull) return undefined;
    const of = R.measureShapeVolumeProperties(here);
    const box = here.boundingBox.bounds;
    const long = half.map((h, i) => (h > 0 ? 2 * h : box[1][i]! - box[0][i]!)); // of all of it
    const part = (of.volume / long.reduce((a, b) => a * b, 1)) * n;
    const parts = Math.round(part);
    if (Math.abs(part - parts) > 1e-6 || (parts !== 1 && parts !== n - 1)) return undefined;
    // the middle of one part is half way out in each direction, and that of all but one is off the other way by so much less
    const off = parts === 1 ? 0.5 : 0.5 / (n - 1);
    const middle = of.centerOfMass.map((x, i) => (parted[i] ? (x - at[i]!) / half[i]! : 0));
    if (!middle.every((x, i) => !parted[i] || Math.abs(Math.abs(x) - off) < 1e-6)) return undefined;
    return { parts, into: middle.map((x) => (parts === 1 ? Math.sign(x) : -Math.sign(x))) };
  }

  /** Whether the two sides that meet are whole, and nothing else stands there, for as far as a rounding goes, and end squarely. Seen along the edge there are four
   *  corners. One of them is material, and it is rounded off, or three are, and the fourth is filled up to the arc. `rung`: it goes on round a corner at that end. */
  function clear(shape: Shape, i: number, [a, b]: [V, V], r: number, rung: [boolean, boolean]): "edge" | "reach" | { outer: boolean; past: () => Shape } {
    const [u, v] = [(i + 1) % 3, (i + 2) % 3];
    const [first, last] = [a[i]!, b[i]!];
    const thin = r / 100;
    const block = (us: [number, number], vs: [number, number], along: [number, number] = [first, last]): Shape => {
      const [from, to] = [[...a], [...a]] as [V, V];
      [from[i], to[i]] = along;
      [from[u], to[u], from[v], to[v]] = [a[u]! + Math.min(...us), a[u]! + Math.max(...us), a[v]! + Math.min(...vs), a[v]! + Math.max(...vs)];
      return R.makeBox(from, to);
    };
    const answer = (outer: boolean, su: number, sv: number): { outer: boolean; past: () => Shape } => {
      const middle = [...a] as V;
      [middle[u], middle[v]] = [a[u]! + su * r, a[v]! + sv * r];
      return { outer, past: () => block([0, su * r], [0, sv * r]).cut(R.makeCylinder(r, last - first, middle, [0, 1, 2].map((k) => (k === i ? 1 : 0)) as V)) };
    };
    const [low, high] = shape.boundingBox.bounds;
    const ended = [first - thin < low[i]! + same, last + thin > high[i]! - same].every((outside, k) => outside && (k ? last > high[i]! - same : first < low[i]! + same));
    if (ended || (rung[0] && rung[1])) { // nothing comes after its ends, or it goes on round
      const quick = filled(shape.intersect(block([-r, r], [-r, r])) as Shape, a, [0, 1, 2].map((k) => (k === i ? 0 : r)) as V);
      if (quick) return answer(quick.parts === 1, quick.into[u]!, quick.into[v]!);
    }
    const near = shape.intersect(block([-r, r], [-r, r], [first - thin, last + thin])) as Shape;
    /** How much of it is material. */
    const full = (...where: Parameters<typeof block>): number => {
      const all = block(...where);
      return volumeOf(near.intersect(all)) / volumeOf(all);
    };
    const corners = ([[1, 1], [1, -1], [-1, 1], [-1, -1]] as const).map(([su, sv]) => ({ su, sv, tip: full([0, su * thin], [0, sv * thin]) }));
    const [ones, noughts] = [corners.filter((c) => c.tip > 1 - 1e-6), corners.filter((c) => c.tip < 1e-6)];
    if (ones.length + noughts.length < 4) return "reach";
    if (ones.length !== 1 && ones.length !== 3) return "edge";
    const outer = ones.length === 1;
    const { su, sv } = (outer ? ones : noughts)[0]!;
    const [corner, ...sides] = [[[0, su * r], [0, sv * r]], [[0, su * r], [0, -sv * thin]], [[0, -su * thin], [0, sv * r]]] as [number, number][][];
    const [whole, none] = [(part: number) => part > 1 - 1e-6, (part: number) => part < 1e-6];
    for (const [k, past] of ([[first - thin, first], [last, last + thin]] as [number, number][]).entries()) {
      for (const [us, vs] of rung[k] ? [] : outer ? [corner!] : [corner!, ...sides]) {
        const there = full(us!, vs!, past);
        if (!whole(there) && !none(there)) return "reach";
      }
    }
    const good = outer ? whole(full(corner![0]!, corner![1]!)) : none(full(corner![0]!, corner![1]!)) && sides.every(([us, vs]) => whole(full(us!, vs!)));
    return good ? answer(outer, su, sv) : "reach";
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
    const [volume, area] = [volumeOf(c), areaOf(c)];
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
        return { volume: volumeOf(s) / scale ** 3, box: { from: from.map((x) => x / scale) as V, to: to.map((x) => x / scale) as V } };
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
      const { lines, edgeGroups } = m.shape.meshEdges(fine);
      // where a side goes all the way round, the engine has an edge where it starts and ends. Nothing is there to be seen.
      const seams = new Set(m.shape.faces.flatMap((f) => f.edges.filter((e) => oc.BRep_Tool.IsClosed(e.wrapped, f.wrapped)).map((e) => e.hashCode)));
      const at = (xs: number[], i: number, by = 1): V => [xs[i * 3]! / by, xs[i * 3 + 1]! / by, xs[i * 3 + 2]! / by];
      return {
        corners: triangles.map((i) => at(vertices, i, m.scale)), facing: triangles.map((i) => at(normals, i)),
        edges: edgeGroups.filter((g) => !seams.has(g.edgeId)).flatMap((g) => Array.from({ length: g.count }, (_, i) => at(lines, g.start + i, m.scale))),
      };
    },
  };
}

const ends = (b: Box, scale: number): [V, V] => [0, 1].map((k) => axes.map((x) => (b[x][k as 0 | 1] as Fraction).toNumber() * scale)) as [V, V];

/** A shape on its own. */
function whole({ form: { kind, box, along, outline } }: Exclude<Step, { do: "round" }>, scale: number): Shape {
  const [from, to] = ends(box, scale);
  if (kind === "box") return R.makeBox(from, to);
  if (outline) {
    const big = ([a, b]: [number, number]): [number, number] => [a * scale, b * scale];
    const pen = R.draw(big(seen(outline[0]!).from));
    for (const p of outline.map(seen)) if (p.arc) pen.threePointsArcTo(big(p.to), big(at(p, 0.5))); else pen.lineTo(big(p.to));
    const k = axes.indexOf(along!);
    if (kind === "pushed") {
      // what is pushed from front to back is drawn on a plane that faces the front, so it starts at the back
      const made = (pen.close().sketchOnPlane((["YZ", "XZ", "XY"] as const)[k]!) as R.Sketch).extrude(to[k]! - from[k]!) as Shape;
      return made.translate([0, 1, 2].map((i) => (i === k ? (k === 1 ? to[i]! : from[i]!) : 0)) as V);
    }
    const up = (pen.close().sketchOnPlane("XZ") as R.Sketch).revolve() as Shape;
    const lies = k === 2 ? up : up.rotate(k ? -90 : 90, [0, 0, 0], k ? [1, 0, 0] : [0, 1, 0]);
    return lies.translate(from.map((f, i) => (i === k ? 0 : (f + to[i]!) / 2)) as V);
  }
  const middle = from.map((f, i) => (f + to[i]!) / 2) as V;
  if (kind === "ball") return R.makeSphere((to[0] - from[0]) / 2).translate(middle);
  const i = axes.indexOf(along!);
  const across = (i + 1) % 3;
  middle[i] = from[i]!;
  return R.makeCylinder((to[across]! - from[across]!) / 2, to[i]! - from[i]!, middle, [0, 1, 2].map((k) => (k === i ? 1 : 0)) as V);
}
