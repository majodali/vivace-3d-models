import assert from "node:assert/strict";
import { test } from "node:test";
import { deg, says } from "./kernel.ts";

const r = 20, R = 40;
const belt = (c: number) => {
  const b = Math.asin((R - r) / c);
  return { straight: c * Math.cos(b), small: Math.PI - 2 * b, length: 2 * c * Math.cos(b) + R * (Math.PI + 2 * b) + r * (Math.PI - 2 * b) };
};

test("the distance that a belt of 610 mm gives", () => {
  let lo = R + r, hi = 1000; // longer apart, longer belt: one answer
  for (let i = 0; i < 60; i++) belt((lo + hi) / 2).length < 610 ? (lo = (lo + hi) / 2) : (hi = (lo + hi) / 2);
  const { straight, small, length } = belt(lo);
  assert.ok(Math.abs(length - 610) < 1e-9);
  says("209.8", lo);
  says("169.1", deg(small));
  says("208.8", straight);
});
test("a crossed belt of that length is tight too, at another distance", () => {
  const c = 201.8;
  const b = Math.asin((R + r) / c);
  assert.ok(Math.abs(2 * c * Math.cos(b) + (R + r) * (Math.PI + 2 * b) - 610) < 0.1);
});
