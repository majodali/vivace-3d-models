// The Mug: without its blends on OpenCascade, and its blends by formula alone, as docs/model.md says what a blend is without
// an engine.

import * as R from "replicad";
import { add, type Solid, type V } from "./kernel.ts";
import { looks, type Run, spun } from "./outlines.ts";

const s = Math.SQRT1_2;
export const [wall, thick, high] = [41, 12, 95]; // how far the wall is from the axis, and how thick the handle is
/** The body, hollowed out and with its brim rounded: half of its section, out from the axis and up. */
export const body: Run = {
  from: [0, 0],
  go: [
    { to: [29, 0] },
    { to: [wall, 12], by: [29 + 12 * s, 12 - 12 * s] },
    { to: [wall, high - 1.5] },
    { to: [wall - 1.5, high], by: [wall - 1.5 + 1.5 * s, high - 1.5 + 1.5 * s] },
    { to: [wall - 2.5, high] },
    { to: [wall - 4, high - 1.5], by: [wall - 2.5 - 1.5 * s, high - 1.5 + 1.5 * s] },
    { to: [wall - 4, 12] },
    { to: [29, 4], by: [29 + 8 * s, 12 - 8 * s] },
    { to: [0, 4] },
  ],
};
/** The axis of the body is at 0, 0. */
export const handle = (): Solid =>
  (new R.Sketcher("XZ").movePointerTo([wall - 2, high - 17]).lineTo([wall + 12, high - 17]).tangentArcTo([wall + 27, high - 32]).lineTo([wall + 27, high - 52]).tangentArcTo([wall + 12, high - 67]).lineTo([wall - 2, high - 67]).done() as R.Sketch)
    .sweepSketch((plane, origin) => R.sketchCircle(thick / 2, { plane, origin })) as unknown as Solid;
export const unblended = (): Solid => add(spun(body), handle());

/** One blend, along the handle from where it meets the wall, and along the wall. At each angle round the handle it is cut across as a parabola, which
 *  starts on the handle, ends on the wall and touches both: its third point is where the two lines that touch it there meet.
 *  `t` goes from the handle to the wall. The handle's middle is at y = 0, z = 0. */
export function blend(angle: number, t: number, onHandle = 10, onWall = 6): V {
  const r = thick / 2;
  const [sin, cos] = [Math.sin(angle), Math.cos(angle)];
  const out = (from: number) => Math.sqrt(wall ** 2 - (from * sin) ** 2); // the wall, so far from the handle's middle
  const start = out(r) + onHandle;
  const end = out(r + onWall);
  const corner = (wall ** 2 - r * sin * (r + onWall) * sin) / end;
  const from = r + onWall * t * t;
  return [(1 - t) ** 2 * start + 2 * t * (1 - t) * corner + t * t * end, from * sin, from * cos];
}
/** Adds up over a disc round the handle's middle: once round in even steps, and each look from the middle out. */
const round = (f: (angle: number, t: number) => number, steps = 200): number =>
  Array.from({ length: steps }, (_, i) => (2 * Math.PI * i) / steps).reduce((sum, angle) => sum + looks.reduce((s, [t, w]) => s + f(angle, t) * w, 0), 0) * ((2 * Math.PI) / steps);
/** What a blend adds, between it, the wall and the handle. */
export const blendVolume = (onHandle = 10, onWall = 6): number =>
  round((angle, t) => {
    const [x, y, z] = blend(angle, t, onHandle, onWall);
    return (x - Math.sqrt(wall ** 2 - y * y)) * Math.hypot(y, z) * 2 * onWall * t;
  });
/** How much of one end of the handle is inside the wall: from its end, which is flat, to the round of the wall. */
export const buried = (): number => round((angle, t) => (Math.sqrt(wall ** 2 - ((thick / 2) * t * Math.sin(angle)) ** 2) - (wall - 2)) * t * (thick / 2) ** 2);
