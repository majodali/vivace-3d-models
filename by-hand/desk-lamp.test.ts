import assert from "node:assert/strict";
import { test } from "node:test";
import { between, cone, cut, cylinder, deg, mass, middleOf, overlap, plus, rad, says, turned, volume, type V } from "./kernel.ts";

const lower = 320, upper = 280;
const shoulder: V = [0, 0, 50];
/** Along an arm that leans to the front, the front being -y. */
const along = (degrees: number, long: number): V => [0, -Math.sin(rad(degrees)) * long, Math.cos(rad(degrees)) * long];

const shade = cut(cone(140, 60, 110, [0, 0, -110]), cone(136, 56, 108, [0, 0, -110])); // its top at the origin
const [base, post] = [cylinder(160, [0, 0, 0], [0, 0, 1], 20), between(16, [0, 0, 20], shoulder)];
const tube = (long: number) => volume(between(12, [0, 0, 0], [0, 0, long])) * 2700e-9;
const [lowerKg, upperKg] = [tube(lower), tube(upper)];
const still = mass([[base, 7850], [post, 7850]]);
const shadeKg = volume(shade) * 2700e-9;
const shadeMiddle = middleOf(shade)[2];
const kg = still.kg + lowerKg + upperKg + shadeKg;

/** The middle of mass, from that of each part, so that many poses cost little. */
function middleOfMass(lean: number, bend: number, tilt: number): V {
  const elbow = plus(shoulder, along(lean, lower));
  const head = plus(elbow, along(lean + bend, upper));
  const parts: [number, V][] = [
    [still.kg, still.middle],
    [lowerKg, plus(shoulder, along(lean, lower / 2))],
    [upperKg, plus(elbow, along(lean + bend, upper / 2))],
    [shadeKg, plus(head, along(lean + bend - tilt, shadeMiddle))],
  ];
  return [0, 1, 2].map((i) => parts.reduce((s, [m, p]) => s + m * p[i as 0], 0) / kg) as V;
}

/** Where the joints must be for the head to be `front` and `up` from the shoulder: two answers. */
const reach = (front: number, up: number) => [1, -1].map((elbow) => {
  const bend = elbow * Math.acos((front ** 2 + up ** 2 - lower ** 2 - upper ** 2) / (2 * lower * upper));
  const lean = Math.atan2(front, up) - Math.atan2(upper * Math.sin(bend), lower + upper * Math.cos(bend));
  return { lean: deg(lean), bend: deg(bend), tilt: deg(lean + bend) };
});

test("pose reading: two answers in range, and one with bend more than 0°", () => {
  const answers = reach(300, 250);
  for (const { lean, bend, tilt } of answers) {
    const head = plus(plus(shoulder, along(lean, lower)), along(lean + bend, upper));
    assert.ok(Math.abs(head[1] + 300) < 1e-9 && Math.abs(head[2] - 300) < 1e-9);
    assert.ok(lean >= 0 && lean <= 100 && Math.abs(bend) <= 150 && Math.abs(tilt) <= 150);
  }
  const [reading] = answers.filter((a) => a.bend > 0);
  says("5.1", reading!.lean);
  says("99.1", reading!.bend);
  says("104.2", reading!.tilt);
  const hung = turned(shade, reading!.lean + reading!.bend - reading!.tilt, [0, 0, 0], [1, 0, 0]);
  says("190", hung.boundingBox.bounds[0][2] + 300);
});
test("only the pairs that are excused overlap, at the start and at reading; folded up, another does", () => {
  const overlapping = (lean: number, bend: number, tilt: number) => {
    const elbow = plus(shoulder, along(lean, lower));
    const head = plus(elbow, along(lean + bend, upper));
    const hung = turned(shade, lean + bend - tilt, [0, 0, 0], [1, 0, 0]).translate(head);
    const parts = Object.entries({ base, post, lower: between(12, shoulder, elbow), upper: between(12, elbow, head), shade: hung });
    return parts.flatMap(([a, one], i) =>
      parts.slice(i + 1).filter(([, two]) => overlap(one, two) > 1e-3).map(([b]) => `${a} ${b}`));
  };
  const excused = ["post lower", "lower upper", "upper shade"];
  const { lean, bend, tilt } = reach(300, 250)[0]!;
  for (const pair of [...overlapping(0, 0, 0), ...overlapping(lean, bend, tilt)]) assert.ok(excused.includes(pair), pair);
  assert.ok(overlapping(0, 150, 150).includes("base shade"));
});
test("mass", () => says("3.61", kg));
test("the middle of mass is above the base, every 5° of each joint", () => {
  let furthest = 0;
  for (let l = 0; l <= 100; l += 5) for (let b = -150; b <= 150; b += 5) for (let t = -150; t <= 150; t += 5)
    furthest = Math.max(furthest, Math.abs(middleOfMass(l, b, t)[1]));
  assert.ok(furthest < 80, `${furthest} mm from the axis`);
});
