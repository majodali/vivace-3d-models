// What the tool asks of a geometry engine. A solid and its turn are described to it, and
// what comes back is a number, so nothing here depends on whose engine it is.

import type { Turn } from "../motion.ts";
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
