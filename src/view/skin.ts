// The outside of a solid as triangles, for drawing. A box with boxes cut from it is seen as
// a grid of cells, some of them empty: there is a face wherever a full one meets an empty one.

import { axes, pieces, type Solid } from "../solids.ts";

type V = [number, number, number];

/** The corners of triangles, three by three, going round so that they face outward. */
export function skin(s: Solid): V[] {
  const all = pieces(s);
  const at = axes.map((x) => [...new Map(all.flatMap((b) => b[x]).map((f) => [`${f.n}/${f.d}`, f])).values()].sort((a, b) => a.compare(b)));
  const n = at.map((a) => a.length - 1) as V;
  const full = new Set<number>();
  const cell = (i: number, j: number, k: number) => (i < 0 || j < 0 || k < 0 || i >= n[0] || j >= n[1] || k >= n[2] ? -1 : i + n[0] * (j + n[1] * k));
  for (const b of all) {
    const [i, j, k] = axes.map((x, a) => [0, 1].map((e) => at[a]!.findIndex((f) => f.compare(b[x][e as 0 | 1]) === 0))) as [V, V, V];
    for (let p = i[0]; p < i[1]; p++) for (let q = j[0]; q < j[1]; q++) for (let r = k[0]; r < k[1]; r++) full.add(cell(p, q, r));
  }
  const places = at.map((a) => a.map((f) => f.toNumber()));
  const out: V[] = [];
  for (const c of full) {
    const p: V = [c % n[0], Math.floor(c / n[0]) % n[1], Math.floor(c / (n[0] * n[1]))];
    for (const a of [0, 1, 2]) for (const side of [0, 1]) {
      const next = [...p] as V;
      next[a]! += side ? 1 : -1;
      if (full.has(cell(...next))) continue;
      const [u, v] = [(a + 1) % 3, (a + 2) % 3];
      const corner = (du: number, dv: number): V => {
        const q = [...p] as V;
        q[a]! += side; q[u]! += du; q[v]! += dv;
        return q.map((i, x) => places[x]![i]!) as V;
      };
      const [w, x, y, z] = [corner(0, 0), corner(1, 0), corner(1, 1), corner(0, 1)];
      out.push(...(side ? [w, x, y, w, y, z] : [w, y, x, w, z, y]));
    }
  }
  return out;
}
