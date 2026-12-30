import { add, box, cut, cylinder, keepWithin, type Solid, type V } from "./kernel.ts";

const upDown: V = [0, 0, 1];
const frontBack: V = [0, 1, 0];

export function bracket({ boltHole = 6.6, thickness = 5 } = {}): Solid {
  const foot = box([0, 0, 0], [60, 50, thickness]);
  const whole = add(foot, box([0, 50 - thickness, 0], [60, thickness, 40]));
  const arched = keepWithin(whole, cylinder(80, [30, -100, 0], frontBack, 300));
  const holed = cut(
    arched,
    cylinder(boltHole, [12, 15, -100], upDown, 300),
    cylinder(boltHole, [48, 15, -100], upDown, 300),
    cylinder(8.4, [30, -100, 25], frontBack, 300),
  );
  return holed.fillet(4, (e) => e.inDirection("X").containsPoint([30, 50 - thickness, thickness])) as Solid;
}
