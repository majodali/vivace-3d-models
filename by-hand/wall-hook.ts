import { cut, cylinder, type Solid } from "./kernel.ts";
import { pushed, type Run } from "./outlines.ts";

/** Seen from the side: how far back, and how high, from the front and the bottom of it all. */
export const side: Run = {
  from: [40, 90],
  go: [
    { to: [40, 20] },
    { to: [0, 20], by: [20, 0] },
    { to: [0, 35] },
    { to: [4, 32] },
    { to: [4, 20] },
    { to: [36, 20], by: [20, 4] },
    { to: [36, 90] },
    { to: [40, 90] },
  ],
};
export const hook = (): Solid =>
  cut(pushed(side, 20), cylinder(5, [10, -100, 80], [0, 1, 0], 300), cylinder(5, [10, -100, 50], [0, 1, 0], 300));
