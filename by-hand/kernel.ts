// Helpers for models built by hand on OpenCascade. Not the prototype: nothing here
// reads the notation. Directions: right is +x, back is +y, up is +z (docs/model.md).

import assert from "node:assert/strict";
import { createRequire } from "node:module";
import * as R from "replicad";

export type V = [number, number, number];
export type Solid = R.Shape3D;

const factory = createRequire(import.meta.url)("replicad-opencascadejs");
R.setOC(await (factory.default ?? factory)());

/** A box from its front left bottom corner and its size: wide, deep, high. */
export const box = (at: V, size: V): Solid =>
  R.makeBox(at, [at[0] + size[0], at[1] + size[1], at[2] + size[2]]);

/** A cylinder from the middle of one end, along a direction. */
export const cylinder = (across: number, from: V, dir: V, long: number): Solid =>
  R.makeCylinder(across / 2, long, from, dir);

export const between = (across: number, a: V, b: V): Solid =>
  cylinder(across, a, sub(b, a), distance(a, b));

export const ball = (across: number, middle: V): Solid =>
  R.makeSphere(across / 2).translate(middle);

/** An upright cone from the middle of its bottom. */
export const cone = (bottom: number, top: number, high: number, at: V): Solid =>
  (
    R.draw([0, 0])
      .lineTo([bottom / 2, 0])
      .lineTo([top / 2, high])
      .lineTo([0, high])
      .close()
      .sketchOnPlane("XZ") as R.Sketch
  )
    .revolve()
    .translate(at);

/** Turned about a line through `about`, along `axis`, by the right-hand rule. */
export const turned = (s: Solid, degrees: number, about: V, axis: V): Solid =>
  degrees === 0 ? s.clone() : s.clone().rotate(degrees, about, axis);

export const cut = (s: Solid, ...by: Solid[]): Solid => by.reduce((a, b) => a.cut(b), s);
export const add = (s: Solid, ...by: Solid[]): Solid => by.reduce((a, b) => a.fuse(b), s);
export const keepWithin = (s: Solid, by: Solid): Solid => s.intersect(by) as Solid;

export const volume = (s: Solid): number => R.measureVolume(s);
export const area = (s: Solid): number => R.measureArea(s);
export const gap = (a: Solid, b: Solid): number => R.measureDistanceBetween(a, b);

/** The volume two solids share. */
export function overlap(a: Solid, b: Solid): number {
  const both = a.intersect(b);
  return both.isNull ? 0 : Math.abs(R.measureVolume(both));
}

export const middleOf = (s: Solid): V =>
  R.measureShapeVolumeProperties(s).centerOfMass as V;

/** The middle of the mass of several solids, each with its density in kg/m3; and the mass in kg. */
export function mass(parts: [Solid, number][]): { kg: number; middle: V } {
  let kg = 0;
  const at: V = [0, 0, 0];
  for (const [s, density] of parts) {
    const m = volume(s) * density * 1e-9; // mm3 to m3
    const c = middleOf(s);
    kg += m;
    for (const i of [0, 1, 2] as const) at[i] += m * c[i];
  }
  return { kg, middle: at.map((x) => x / kg) as V };
}

/** The size of the box round some solids: wide, deep, high. */
export function overall(...parts: Solid[]): V {
  const lo: V = [Infinity, Infinity, Infinity];
  const hi: V = [-Infinity, -Infinity, -Infinity];
  for (const p of parts) {
    const [a, b] = p.boundingBox.bounds;
    for (const i of [0, 1, 2] as const) {
      lo[i] = Math.min(lo[i], a[i]);
      hi[i] = Math.max(hi[i], b[i]);
    }
  }
  return [hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]];
}

export const sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const plus = (a: V, b: V): V => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const distance = (a: V, b: V): number => Math.hypot(...sub(a, b));
export const rad = (degrees: number): number => (degrees * Math.PI) / 180;
export const deg = (radians: number): number => (radians * 180) / Math.PI;

/** Right to the digits written: 412.5 is said of 412.46, and not of 412.4 (as V14 in vivace-visualization). */
export function says(written: string, value: number, what = "value"): void {
  const digits = written.split(".")[1]?.length ?? 0;
  assert.equal(value.toFixed(digits).replace(/^-(0(\.0*)?)$/, "$1"), written, what);
}
