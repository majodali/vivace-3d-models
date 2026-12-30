// The same questions asked of Manifold, which works with flat faces. It is the second
// opinion on what the tool's own engine says of turned parts, and shares no code with it.

import start, { type Manifold, type Mat4 } from "manifold-3d";
import { axes, type Box, type Solid } from "../solids.ts";
import type { At, Engine } from "./engine.ts";

const round = 256; // flat faces round a ball

export async function manifold(): Promise<Engine> {
  const engine = await start();
  engine.setup();
  const M = engine.Manifold;
  const numbers = (b: Box): [[number, number, number], [number, number, number]] =>
    [axes.map((x) => b[x][0].toNumber()), axes.map((x) => b[x][1].sub(b[x][0]).toNumber())] as [[number, number, number], [number, number, number]];
  const box = (b: Box): Manifold => {
    const [at, long] = numbers(b);
    return M.cube(long).translate(at);
  };
  const made = new WeakMap<Solid, Manifold>();
  function make(s: Solid): Manifold {
    let m = made.get(s);
    if (!m) {
      const [at, long] = numbers(s.box);
      m = s.ball ? M.sphere(long[0] / 2, round).translate(at.map((x) => x + long[0] / 2) as typeof at) : s.cuts.reduce((b, c) => b.subtract(box(c)), box(s.box));
      made.set(s, m);
    }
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
  };
}
