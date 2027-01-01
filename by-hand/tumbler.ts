import type { P, Run } from "./outlines.ts";

const s = Math.SQRT1_2;
/** Half of the section, out from the axis and up. */
export const tumbler = (height = 95): Run => ({
  from: [0, 0],
  go: [
    { to: [29, 0] },
    { to: [41, 12], by: [29 + 12 * s, 12 - 12 * s] },
    { to: [41, height - 2] },
    { to: [37, height - 2], by: [39, height] },
    { to: [37, 12] },
    { to: [29, 4], by: [29 + 8 * s, 12 - 8 * s] },
    { to: [0, 4] },
  ] satisfies { to: P; by?: P }[],
});
