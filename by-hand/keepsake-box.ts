import { ball, box, cut, turned, type Solid, type V } from "./kernel.ts";

const hinge: V = [0, 138, 89];
const lidShut = box([0, 0, 89], [218, 138, 9]);
const knobShut = ball(16, [109, -8, 93.5]);

export const body = cut(box([0, 0, 0], [218, 138, 89]), box([9, 9, 9], [200, 120, 80]));
/** The front moves up, so the turn is against the right-hand rule about +x. */
const at = (s: Solid, opening: number) => turned(s, -opening, hinge, [1, 0, 0]);
export const lid = (opening = 0) => at(lidShut, opening);
export const knob = (opening = 0) => at(knobShut, opening);
