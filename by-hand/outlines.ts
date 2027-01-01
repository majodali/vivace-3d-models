// Outlines of straight lines and arcs, pushed and spun: by formula, and on OpenCascade.
// Not the prototype: nothing here reads the notation.

import * as R from "replicad";
import type { Solid } from "./kernel.ts";

export type P = [number, number];
/** To a point. An arc also says a point that it goes through on the way. */
export type Go = { to: P; by?: P };
export interface Run { from: P; go: Go[] }

/** On a plane through x, y, z = 0. A half section is closed along the axis. */
const drawn = ({ from, go }: Run, plane: "XZ" | "YZ"): R.Sketch =>
  go.reduce((d, { to, by }) => (by ? d.threePointsArcTo(to, by) : d.lineTo(to)), R.draw(from)).close().sketchOnPlane(plane) as R.Sketch;
/** Each point is how far out from an upright axis, and how high. */
export const spun = (run: Run): Solid => drawn(run, "XZ").revolve() as Solid;
/** Each point is how far back and how high. From the left, at 0, to the right. */
export const pushed = (run: Run, wide: number): Solid => drawn(run, "YZ").extrude(wide) as Solid;

interface Arc { c: P; r: number; a: number; turn: number }
function arcOf(p: P, m: P, q: P): Arc {
  // the middle of the circle through three points
  const d = 2 * (p[0] * (m[1] - q[1]) + m[0] * (q[1] - p[1]) + q[0] * (p[1] - m[1]));
  const s = ([x, y]: P) => x * x + y * y;
  const c: P = [(s(p) * (m[1] - q[1]) + s(m) * (q[1] - p[1]) + s(q) * (p[1] - m[1])) / d, (s(p) * (q[0] - m[0]) + s(m) * (p[0] - q[0]) + s(q) * (m[0] - p[0])) / d];
  const at = ([x, y]: P) => Math.atan2(y - c[1], x - c[0]);
  const way = Math.sign((m[0] - p[0]) * (q[1] - m[1]) - (m[1] - p[1]) * (q[0] - m[0])); // 1 is anticlockwise
  const turn = (((at(q) - at(p)) * way) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI);
  return { c, r: Math.hypot(p[0] - c[0], p[1] - c[1]), a: at(p), turn: turn * way };
}
/** Where to look between 0 and 1, and how much each look counts, to add up something smooth (Gauss, 8 points). */
export const looks: P[] = ([[0.1834346424956498, 0.362683783378362], [0.525532409916329, 0.3137066458778873], [0.7966664774136267, 0.2223810344533745], [0.9602898564975363, 0.1012285362903763]] as P[])
  .flatMap(([x, w]) => [[(1 + x) / 2, w / 2], [(1 - x) / 2, w / 2]] as P[]);
/** The integral of f along a run, in eight parts to a line. */
function along(run: Run, f: (at: P, step: P) => number): number {
  let [sum, p] = [0, run.from];
  for (const { to, by } of run.go) {
    const arc = by && arcOf(p, by, to);
    for (let k = 0; k < 8; k++) for (const [x, w] of looks) {
      const t = (k + x) / 8;
      const angle = arc ? arc.a + arc.turn * t : 0;
      const at: P = arc ? [arc.c[0] + arc.r * Math.cos(angle), arc.c[1] + arc.r * Math.sin(angle)] : [p[0] + (to[0] - p[0]) * t, p[1] + (to[1] - p[1]) * t];
      const step: P = arc ? [-arc.r * arc.turn * Math.sin(angle), arc.r * arc.turn * Math.cos(angle)] : [to[0] - p[0], to[1] - p[1]];
      sum += (f(at, step) * w) / 8;
    }
    p = to;
  }
  return sum;
}
/** What is inside, and how long the line is. */
export const areaIn = (run: Run): number => Math.abs(along(run, ([x], [, dy]) => x * dy));
export const lengthOf = (run: Run): number => along(run, (_, [dx, dy]) => Math.hypot(dx, dy));
/** A disc at each height, out to the line, added or taken away: and a ring for each piece of the line. */
export const spunVolume = (run: Run): number => Math.abs(along(run, ([x], [, dy]) => Math.PI * x * x * dy));
export const spunSurface = (run: Run): number => along(run, ([x], [dx, dy]) => 2 * Math.PI * x * Math.hypot(dx, dy));
