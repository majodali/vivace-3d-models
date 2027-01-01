// Each change breaks one thing in the Bookshelf. What the tool then says is pinned.

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { check } from "../src/check.ts";
import { read } from "../src/read.ts";
import { lines } from "../src/tell.ts";

const shelf = readFileSync(new URL("../examples/bookshelf.3d", import.meta.url), "utf8");

/** What is said of the first model, and what the file gets wrong about it. */
function told(source: string): string[] {
  const f = read(source);
  if (f.problems.length) return f.problems.map((p) => p.text + lines(p.at));
  const r = check(f.models, f.models[0]!.name);
  return [r.verdict, ...r.problems.map((p) => p.text + lines(p.at)), ...[...r.expected, ...r.refused].filter((c) => !c.holds).map((c) => `${c.text}: ${c.found}${lines([c.at])}`)];
}
const cases: Record<string, [what: string, from: string | RegExp, to: string, told: string[]][]> = {
  "what is open is told once for each relation that is missing": [
    ["nothing holds the top shelf", /    the last shelf.*\n/, "", ["open", "Nothing settles gap. [line 13]"]],
    ["the panel has no bottom", "top and bottom are level with the left side's\n\n  relations", "top is level with the left side's\n\n  relations", ["open", "Nothing settles how high back panel is. [line 28]"]],
    ["the right side is loose", /    its right is width right.*\n/, "", ["open", "Right side can still slide left or right. [line 19]"]],
    ["the shelves hold on to nothing", /    its left touches the left side's right\n    its right touches the right side's left\n/, "", ["open", "Nothing settles how wide shelf 1, shelf 2, shelf 3, shelf 4 and shelf 5 are, nor where they are, left or right. [line 23]"]],
  ],
  "relations that cannot all be so are named": [
    ["a second height", "a box, board wide\n", "a box, board wide, 1700 mm high\n", ["contradiction", "These cannot all be so: together they are out by 100 mm. Change or take out one of them. [lines 8, 17, 19, 21]"]],
    ["one shelf, which is both the first and the last", "shelves: 5", "shelves: 1", ["contradiction", "These cannot all be so: together they are out by 1722 mm. Change or take out one of them. [lines 8, 10, 11, 17, 23, 35, 37]"]],
  ],
  "a slip is told once, at its cause": [
    ["a unit left out", "board: 18 mm", "board: 18", ["cannot be read", `"board" is given without a unit, so it is a count, and a length is needed. [lines 10, 17, 19, 23]`]],
    ["half a shelf", "shelves: 5", "shelves: 2.5", ["cannot be read", `"shelves" is 2.5, and a whole number is needed here. [lines 23, 36]`]],
    ["a count to be worked out", "shelves: 5", "shelves: worked out", ["cannot be read", `"shelves" is worked out, and a pattern needs a count that is given. [lines 23, 36]`]],
    ["a letter left out", "plinth above", "plint above", ["cannot be read", `"shelf 1's bottom is plint above the left side's bottom" cannot be read: there is no size called "plint". Is it "plinth" that is meant? [line 35]`]],
    ["a pattern that starts too soon", "from 2 to", "from 1 to", ["cannot be read", `"shelf 1's bottom is gap above shelf 0's top" cannot be read: there is no part called "shelf 0". Is it "shelf 1" that is meant? [line 36]`]],
    ["no number in the name", "shelf {n},", "shelf,", ["cannot be read", `Every part this makes is called "shelf". Put the number in its name, as in "shelf {n}". [line 23]`]],
    ["a pattern of none, where one is needed", "shelves: 5", "shelves: 0", ["cannot be read", `There is no "shelf", as its pattern goes from 1 to 0, and this needs one. [lines 35, 37]`]],
    ["two of one name", "part back panel", "part left side", ["cannot be read", `There are two parts called "left side". [lines 17, 28]`]],
    ["an unknown part", "the left side's right\n    its right", "the left panel's right\n    its right", ["cannot be read", `"its left touches the left panel's right" cannot be read: there is no part called "left panel". [line 24]`]],
  ],
  "what is asked for in another way is told the way there is": [
    ["two sides and one", "its top and bottom are level with the left side's\n\n  relations", "its top and bottom are 5 mm inside the left side's top\n\n  relations", ["cannot be read", `"its top and bottom are 5 mm inside the left side's top" cannot be read: it is not clear which side goes with which. Say them one at a time. [line 32]`]],
    ["a list with no and", "its top and bottom are level with the left side's\n\n  relations", "its top, bottom are level with the left side's\n\n  relations", ["cannot be read", `"its top, bottom are level with the left side's" cannot be read: "top, bottom" needs "and" before the last: "top and bottom". [line 32]`]],
    ["the pattern and not the one", "its right touches the right side's left", "its right is level with the shelf's left", ["cannot be read", `"its right is level with the shelf's left" cannot be read: there is no part called "shelf". There is "shelf 1". Where a pattern makes them, the one that it is making is "shelf {n}". [line 25]`]],
    ["relations: beneath a part", "    its right touches the right side's left\n", "    relations:\n      its right touches the right side's left\n", [`Relations stand right beneath a part, without "relations:" over them. [line 25]`]],
  ],
  "places that do not go together": [
    ["two fronts", "touches the left side's back", "touches the left side's front", ["cannot be read", `"its front touches the left side's front" cannot be read: a front cannot touch a front from outside. Sides that touch face each other, as a top and a bottom do. [line 29]`]],
    ["above, of a side", "is width right of", "is width above", ["cannot be read", `"its right is width above the left side's left" cannot be read: "above" is said of places that lie up and down, and a right does not. [line 20]`]],
    ["no side said", "touches the left side's back", "touches the left side", ["cannot be read", `"its front touches the left side" cannot be read: "the left side" does not say which side. Say "the left side's top", or another side. [line 29]`]],
    ["level, and nowhere near", "its top and bottom are level with the left side's\n\n  relations", "its top is 10 mm below the left side's bottom\n    its bottom is 90 mm below the left side's bottom\n\n  relations", [
      "not sound", "back panel's front touches the left side's back: they are level, and do not meet anywhere. [line 29]",
      "overall: 800 mm wide, 286 mm deep, 1800 mm high: it is 800 mm wide, 286 mm deep, 1890 mm high [line 48]", "mass is 23.0 kg: mass is about 18.89 kg, and not 23 kg [line 49]"]],
    ["the panel set in", "front touches the left side's back", "back is level with the left side's back", [
      "not sound", "left side and back panel overlap, by 18 mm x 6 mm x 1800 mm. [lines 17, 28]", "right side and back panel overlap, by 18 mm x 6 mm x 1800 mm. [lines 19, 28]",
      "shelf 1 and back panel overlap, by 764 mm x 6 mm x 18 mm, and 4 more pairs from the same lines. [lines 23, 28]",
      "overall: 800 mm wide, 286 mm deep, 1800 mm high: it is 800 mm wide, 280 mm deep, 1800 mm high [line 47]"]],
  ],
  "what the file says of itself": [
    ["a number that is out by its last digit", "gap is 412.5 mm", "gap is 412.4 mm", ["sound", "gap is 412.4 mm: gap is 412.5 mm, and not 412.4 mm [line 46]"]],
    ["fewer digits are fine", "gap is 412.5 mm", "gap is 413 mm", ["sound"]],
    ["refused, for another reason", "because: gap is 228 mm, and must be at least 250 mm", "because: it falls over", ["sound", "with shelves: 8: it is refused, and for another reason than the one given: gap is 228 mm, and must be at least 250 mm [line 51]"]],
    ["overall, by the names of sizes", "overall: 800 mm wide, 286 mm deep, 1800 mm high", "overall: width wide, depth deep, height high", ["sound", "overall: width wide, depth deep, height high: it is 800 mm wide, 286 mm deep, 1800 mm high [line 47]"]],
    ["overall, by a name there is not", "overall: 800 mm wide, 286", "overall: widht wide, 286", ["cannot be read", `There is no size called "widht". Is it "width" that is meant? [line 47]`]],
    ["to be refused, and good", "with shelves: 8", "with shelves: 4", ["sound", "with shelves: 4: nothing is wrong with it [line 51]"]],
  ],
  "what this version does not read is refused, never passed over": [
    ["another shape", "part back panel: a box", "part back panel: a cone", [`"a cone" is not a shape this version can make. It makes a box, a ball, a cylinder, and an outline that is pushed or spun round. [line 28]`]],
    ["a wish among the relations", "relations:", "relations:\n    gap is at least 200 mm", ["cannot be read", `A relation settles something, and "at least" leaves it open. Put this under "must hold:" to have it tested. [line 35]`]],
    ["a word that is nearly right", "must hold:", "must holds:", [`"must holds:" is not something a model can say in this version. It reads about, left and right, sizes, made of, part, relations, may float, must hold, expect and refused. [line 39]`]],
    ["whose left", "  sizes:", "  left and right: mine\n\n  sizes:", [`"mine" is not a standard viewpoint. They are "as you face it", "its own" and "on the map". [line 6]`]],
    ["five spaces", "    width: 800", "     width: 800", ["This line is indented by 5 spaces, so it is not clear what it is under. Each level is two spaces more than the line it belongs to. [line 7]"]],
    ["a name that is a side", "part back panel", "part back", [`"back" cannot be the name of a part, because it is what a side is called. [line 28]`]],
  ],
};
for (const [about, all] of Object.entries(cases))
  test(about, async (t) => {
    for (const [what, from, to, expected] of all)
      await t.test(what, () => {
        const changed = shelf.replace(from, to);
        assert.notEqual(changed, shelf, "nothing was changed");
        assert.deepEqual(told(changed), expected);
      });
  });
