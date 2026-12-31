// What the tool asks of a geometry engine. A solid is described to it by its steps, and only
// numbers come back, so nothing here depends on whose engine it is.

import type { Turn } from "../motion.ts";
import type { Before } from "../rounding.ts";
import type { Axis } from "../sentence.ts";
import type { Solid } from "../solids.ts";

export interface At { solid: Solid; turn: Turn | undefined }
export interface Engine {
  name: string;
  /** How far the engine's own shapes may be from the exact ones, in mm. */
  error(s: Solid): number;
  /** How far one goes into the other, in mm, or 0 if they share no space. An engine that cannot tell how far says Infinity. */
  into(a: At, b: At): number;
  /** The shortest way from one to the other, in mm. 0 if they touch or overlap. */
  between(a: At, b: At): number;
}

export type V = [number, number, number];
export interface Span { from: V; to: V }
/** Of a rounding: how many corners it went on round that were rounded before, and where it met an edge that was rounded before in a crease. */
export interface Round { step: number; corners: number; creases: { edge: number; before: Before }[] }
/** `bodies`: how many separate pieces it is in. */
export interface Made { volume: number; surface: number; box: Span; bodies: number; rounds: Round[] }
/** Why it could not be made, at which step, and of a rounding at which of its edges, and with which other. "nothing": nothing is left. "edge": there is no such edge by then.
 *  "round": the edge cannot be rounded so far. "reach": the rounding would come to
 *  where one of the two sides is cut away, or something else stands. "runs": the edge does not end where the two sides that were named do,
 *  but goes on, round a corner or straight. "again": it is rounded already. "third", "tight" and "corner" are those of
 *  rounding.ts. "fails": the engine cannot do it, and does not say why. */
export interface NotMade { not: "nothing" | "edge" | "round" | "reach" | "runs" | "again" | "third" | "tight" | "corner" | "fails"; step: number; edge?: number; other?: number; before?: Before }
/** Corners of triangles, three by three, with the direction that the surface faces there. And its edges, as pairs of ends. */
export interface Skin { corners: V[]; facing: V[]; edges: V[] }

/** An engine that can make every solid of the language, round ones too. Nothing it is asked is turned. All is in mm. */
export interface Full {
  name: string;
  /** A volume or a surface may be out by this part of it, and a length by this part of the whole. */
  error: { measure: number; length: number };
  make(s: Solid): Made | NotMade;
  /** Each piece of what both take up, and the box round it. None if they share nothing. */
  shared(a: Solid, b: Solid): { volume: number; box: Span }[];
  /** Does some of one lie against the other, in one direction if one is given? An edge along an edge is not enough. */
  touch(a: Solid, b: Solid, along?: Axis): boolean;
  apart(a: Solid, b: Solid): number;
  /** For drawing. */
  skin(s: Solid): Skin;
}

/** An engine that makes a solid its own way, to be held against a full one. It is out by no more than it says. */
export interface Second extends Engine {
  measure(s: Solid): { volume: number; surface: number; error: { volume: number; surface: number } } | undefined;
}
export interface Engines { second?: Second; full?: Full }
