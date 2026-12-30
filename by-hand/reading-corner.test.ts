import assert from "node:assert/strict";
import { test } from "node:test";
import { bookshelf } from "./bookshelf.ts";
import { box, cut, gap, overlap, says, turned, volume, type Solid } from "./kernel.ts";

const room = box([0, 0, 0], [3600, 3000, 2400]);
const floor = box([-120, -120, -100], [3840, 3240, 100]);
const walls = cut(box([-120, -120, 0], [3840, 3240, 2400]), room,
  box([300, -120, 0], [900, 120, 2050]), box([1200, 3000, 900], [1200, 120, 1200]));
const doorShut = box([303, -40, 5], [894, 40, 2040]);
const door = (opening: number) => turned(doorShut, opening, [303, 0, 0], [0, 0, 1]);
const chair = box([300, 1850, 0], [750, 750, 900]);
const walkway = box([350, 0, 0], [800, 1850, 2000]);
// faces left: its front, -y, is turned to -x; its left is then towards the room's back
const shelf = bookshelf({ width: 900 }).parts.map((p) =>
  turned(p.solid, -90, [0, 0, 0], [0, 0, 1]).translate([3600 - 286, 2900, 0]));

test("sizes", () => {
  says("25.92", volume(room) / 1e9);
  says("13.3", (100 * 1200 * 1200) / (3600 * 3000));
  says("2264", Math.min(...shelf.map((s) => gap(chair, s))));
});
test("no parts overlap, at every whole degree of opening", () => {
  const still: Solid[] = [floor, walls, chair, ...shelf];
  for (const [i, a] of still.entries()) for (const b of still.slice(i + 1)) assert.ok(overlap(a, b) < 1e-3);
  for (let a = 0; a <= 90; a++) for (const s of [walls, floor, chair]) assert.ok(overlap(door(a), s) < 1e-3, `${a}°`);
});
test("the walkway is clear when the door is open, and not when it is half open", () => {
  for (const s of [floor, walls, door(90), chair, ...shelf]) assert.ok(overlap(walkway, s) < 1e-3);
  assert.ok(overlap(walkway, door(45)) > 1e6);
});
