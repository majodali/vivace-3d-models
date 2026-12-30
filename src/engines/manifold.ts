// The same questions asked of Manifold, which works with flat faces. It is the second
// opinion on what the tool's own engine says of turned parts, and on what the full engine
// makes, and shares no code with either.

import start, { type Manifold, type Mat4 } from "manifold-3d";
import { axes, type Box, type Form, type Solid, type Step } from "../solids.ts";
import type { At, Second } from "./engine.ts";

const round = 256; // flat faces round a ball

/** `fine`: how many flat faces round a cylinder. With 512 the Shelf bracket is within 0.03 % of round, in a quarter of a second, and with
 *  256 within 0.1 %, in a tenth. In Node it finds its own file. In a page it is given what is in that file. */
export async function manifold(fine = 512, wasm?: Uint8Array): Promise<Second> {
  const engine = await (start as (o?: object) => ReturnType<typeof start>)(wasm ? { wasmBinary: wasm } : undefined);
  engine.setup();
  const M = engine.Manifold;
  const numbers = (b: Box): [[number, number, number], [number, number, number]] =>
    [axes.map((x) => b[x][0].toNumber()), axes.map((x) => b[x][1].sub(b[x][0]).toNumber())] as [[number, number, number], [number, number, number]];
  const box = (b: Box): Manifold => {
    const [at, long] = numbers(b);
    return M.cube(long).translate(at);
  };
  /** Along x, y or z, from the middle of its first end. */
  function cylinder(along: number, at: number[], r: number, long: number): Manifold {
    const up = M.cylinder(long, r, r, fine);
    const lying = along === 2 ? up : along === 0 ? up.rotate([0, 90, 0]) : up.rotate([-90, 0, 0]);
    return lying.translate(at as [number, number, number]);
  }
  function whole({ kind, box: b, along }: Form): Manifold {
    const [at, long] = numbers(b);
    if (kind === "box") return box(b);
    const middle = at.map((x, i) => x + long[i]! / 2) as typeof at;
    if (kind === "ball") return M.sphere(long[0] / 2, round).translate(middle);
    const i = axes.indexOf(along!);
    middle[i] = at[i]!;
    return cylinder(i, middle, long[(i + 1) % 3]! / 2, long[i]!);
  }
  /** Seen along the edge there are four corners. Where one is material, what is outside the arc goes. Where three are, the fourth is filled up
   *  to it. Where two or four are, or none, there is no edge, as where a slot goes through it. */
  function rounded(m: Manifold, { along, edge, by }: Extract<Step, { do: "round" }>): Manifold | undefined {
    const [at, long] = numbers(edge);
    const i = axes.indexOf(along);
    const [u, v] = [(i + 1) % 3, (i + 2) % 3];
    const r = by.toNumber();
    /** From the edge so far into one of the four corners, from one place along it to another. */
    const beside = (su: number, sv: number, far: number, [a, b] = [at[i]!, at[i]! + long[i]!]): Manifold => {
      const [from, size] = [[...at], [...long]] as [typeof at, typeof long];
      [from[i], size[i]] = [a, b - a];
      size[u] = size[v] = far;
      if (su < 0) from[u]! -= far;
      if (sv < 0) from[v]! -= far;
      return M.cube(size).translate(from);
    };
    const four = [[1, 1], [1, -1], [-1, 1], [-1, -1]] as const;
    const near = m.intersect(M.union(four.map(([su, sv]) => beside(su, sv, r / 1000)))); // so that all of it is asked for once
    const tips = four.map(([su, sv]) => near.intersect(beside(su, sv, r / 1000)).decompose().map((x) => x.boundingBox()).map((x) => [x.min[i]!, x.max[i]!] as const));
    const stops = [...new Set([at[i]!, at[i]! + long[i]!, ...tips.flat(2)])].sort((a, b) => a - b);
    let [some, out] = [false, m];
    for (const [k, to] of stops.slice(1).entries()) {
      const from = stops[k]!;
      if (to - from < long[i]! * 1e-9) continue;
      const full = four.filter((_, q) => tips[q]!.some(([a, b]) => a < (from + to) / 2 && b > (from + to) / 2));
      const corner = full.length === 1 ? full[0]! : full.length === 3 ? four.find((q) => !full.includes(q))! : undefined;
      if (!corner) continue;
      const middle = [...at];
      [middle[i], middle[u], middle[v]] = [from, at[u]! + corner[0] * r, at[v]! + corner[1] * r];
      const past = beside(corner[0], corner[1], r, [from, to]).subtract(cylinder(i, middle, r, to - from));
      [some, out] = [true, full.length === 1 ? out.subtract(past) : out.add(past)];
    }
    return some ? out : undefined;
  }
  const made = new WeakMap<Solid, Manifold | "not">();
  function made1(s: Solid): Manifold | undefined {
    let m = made.get(s);
    if (!m) {
      m = s.steps.reduce<Manifold | undefined>((m, step) => {
        if (step.do === "start") return whole(step.form);
        if (!m) return undefined;
        if (step.do === "round") return rounded(m, step);
        const tool = whole(step.form);
        return step.do === "add" ? m.add(tool) : step.do === "cut" ? m.subtract(tool) : m.intersect(tool);
      }, undefined) ?? "not";
      made.set(s, m);
    }
    return m === "not" ? undefined : m;
  }
  function make(s: Solid): Manifold {
    const m = made1(s);
    if (!m) throw new Error("Manifold cannot make this.");
    return m;
  }
  function ask(a: At, b: At, question: (a: Manifold, b: Manifold) => number): number {
    const [p, q] = [a, b].map(({ solid, turn }) => {
      const m = make(solid);
      if (!turn) return { m, own: false };
      const n = turn.m.map((row) => row.map((x) => x.toNumber()));
      return { m: m.transform([...[0, 1, 2].flatMap((c) => [n[0]![c]!, n[1]![c]!, n[2]![c]!, 0]), ...turn.t.map((x) => x.toNumber()), 1] as Mat4), own: true };
    }) as [{ m: Manifold; own: boolean }, { m: Manifold; own: boolean }];
    const answer = question(p.m, q.m);
    for (const x of [p, q]) if (x.own) x.m.delete();
    return answer;
  }
  const long = (a: At, b: At) => Math.max(...[a, b].flatMap((x) => numbers(x.solid.box).flat().map(Math.abs)));
  return {
    name: "Manifold",
    error: (s) => (s.ball ? numbers(s.box)[1][0] * 0.5 * (1 - Math.cos(Math.PI / round) ** 2) : 0),
    // it tells how much is shared, and not how deep. What rounding leaves is a skin thinner than a billionth of the size
    into: (a, b) => ask(a, b, (p, q) => {
      const both = p.intersect(q);
      const [volume, area] = [both.volume(), both.surfaceArea()];
      both.delete();
      return volume > 0 && volume > area * 1e-9 * long(a, b) ? Infinity : 0;
    }),
    between: (a, b) => ask(a, b, (p, q) => p.minGap(q, long(a, b) * 4)),
    // Its cylinders are smaller than round ones, by the slices between the faces and the arc, and that is as far as it can be out,
    // over the length that the part has in that direction. A surface can be out by more, where a flat side only just goes into a round one.
    measure(s) {
      const m = made1(s);
      if (!m) return undefined;
      const all = m.boundingBox();
      const size = [0, 1, 2].map((i) => all.max[i]! - all.min[i]!);
      const error = { volume: 1e-9 * size.reduce((a, b) => a * b, 1), surface: 1e-9 * size[0]! * size[1]! };
      for (const step of s.steps) {
        const [i, r, n] = step.do === "round" ? [axes.indexOf(step.along), step.by.toNumber(), fine]
          : step.form.kind === "cylinder" ? [axes.indexOf(step.form.along!), numbers(step.form.box)[1][(axes.indexOf(step.form.along!) + 1) % 3]! / 2, fine]
          : step.form.kind === "ball" ? [0, numbers(step.form.box)[1][0] / 2, round] : [0, 0, round];
        const slices = r * r * (Math.PI - (n / 2) * Math.sin((2 * Math.PI) / n));
        const ball = step.do !== "round" && step.form.kind === "ball"; // its faces are not all of one size
        error.volume += slices * (ball ? 10 * r : size[i]!);
        error.surface += slices * 2 + 5 * 2 * r * (Math.PI - n * Math.sin(Math.PI / n)) * (ball ? 15 * r : size[i]!);
      }
      return { volume: m.volume(), surface: m.surfaceArea(), error };
    },
  };
}
