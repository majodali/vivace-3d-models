// The page, used as a person would, in a real browser. It is passed over where there is
// no browser: `npm test` needs none.

import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { after, test } from "node:test";
import { page as write } from "../src/view/build.ts";

const text = (name: string): string => readFileSync(new URL(`../examples/${name}.3d`, import.meta.url), "utf8");

test("the page holds its text safely, and needs nothing from elsewhere", async () => {
  const html = await write("model A\n  about: </script><script>alert(1)</script>\n", "<b>.3d");
  assert.equal(html.match(/<script>/g)!.length, 2);
  assert.ok(html.includes("<title>&lt;b>.3d</title>"));
  assert.ok(!/(src|href)="?https?:/.test(html));
  assert.ok(html.length < 1e6 && !html.includes('id="full"'), "with nothing round in it, it is small");
});

test("with something round in it, the page has the engines, and the license of each", async () => {
  const html = await write(text("shelf-bracket"), "shelf-bracket.3d");
  assert.equal(html.match(/<script>/g)!.length, 2);
  for (const id of ["full", "second"]) assert.equal(html.split(`<script type="text/plain" id="${id}">`).length, 2);
  for (const words of ["GNU LESSER GENERAL PUBLIC LICENSE", "Version 2.1, February 1999", "Apache License"]) assert.ok(html.includes(words), words);
  assert.ok(!/(src|href)="?https?:/.test(html));
});

// Playwright is not among this project's packages, because only this test uses it.
let playwright: any;
try { playwright = createRequire(import.meta.url)("playwright"); } catch { /* none here */ }
const skip = playwright && existsSync(playwright.chromium.executablePath()) ? false : "there is no browser here";

test("in a browser", { skip }, async (t) => {
  let browser: any, p: any;
  const wrong: string[] = [];
  after(() => browser?.close());
  browser = await playwright.chromium.launch();
  p = await browser.newPage({ viewport: { width: 1200, height: 800 } });
  p.on("pageerror", (e: Error) => wrong.push(e.message));
  const open = async (name: string) => p.setContent(await write(text(name), name));
  const verdict = () => p.textContent("#verdict");
  const at = (name: string) => p.locator("#sizes input[type=number]").nth(["width", "height", "depth", "board", "plinth", "shelves"].indexOf(name));

  await t.test("a size is changed, and put back", async () => {
    await open("bookshelf");
    assert.equal(await verdict(), "sound");
    assert.equal(await p.textContent("#not"), "1 thing was not looked at");
    assert.match(await p.textContent("#looks"), /^whether any part floats \(ask: no parts float\)/);
    assert.match(await p.textContent("#sizes .out"), /^412\.5 mm/);
    await at("shelves").fill("8");
    assert.equal(await verdict(), "not sound");
    assert.equal(await p.textContent("#not"), "");
    assert.match(await p.textContent("#problems"), /gap is 228 mm, and must be at least 250 mm, because a tall book needs it/);
    assert.equal(await p.locator("#parts button").count(), 11);
    assert.equal(await p.locator("#says .no").count(), 0, "what the file says is of the model as written");
    await p.click("#reset");
    assert.equal(await verdict(), "sound");
    assert.equal(await at("shelves").inputValue(), "5");
  });
  await t.test("the other model of the file", async () => {
    await p.selectOption("#model", "Low bookshelf");
    assert.match(await p.textContent("#sizes .out"), /^393 mm/);
  });
  await t.test("a part is chosen", async () => {
    await p.selectOption("#model", "Bookshelf");
    await p.locator("#parts button", { hasText: "shelf 2" }).click();
    assert.match(await p.textContent("#part"), /shelf 2: 764 mm wide, 280 mm deep, 18 mm high/);
    assert.ok((await p.locator("#lines .lit").count()) > 3);
  });
  await t.test("a part is chosen in space", async () => {
    await p.click("#tools [data-from=front]");
    await p.waitForTimeout(100);
    const box = await p.locator("#canvas").boundingBox();
    await p.mouse.click(box.x + box.width / 2, box.y + box.height / 2 - 60);
    assert.match(await p.textContent("#part"), /^(back panel|shelf \d)/);
  });
  await t.test("the text is edited, cannot be read, and is mended", async () => {
    const good = text("bookshelf");
    await p.fill("#source", good.replace("the left side's back", "the left panel's back"));
    assert.equal(await verdict(), "cannot be read");
    assert.ok(await p.isHidden("#unasked"));
    assert.match(await p.textContent("#problems"), /no part called "left panel"/);
    assert.ok(await p.isVisible("#stale"));
    assert.match(await p.textContent("#checks"), /Not tested/);
    await p.fill("#source", good.replace(/    the last shelf.*\n/, ""));
    assert.equal(await verdict(), "open");
    assert.match(await p.textContent("#sizes .out"), /not settled/);
    await p.fill("#source", good);
    assert.equal(await verdict(), "sound");
    assert.ok(!(await p.isVisible("#stale")));
  });
  await t.test("a size with a range slides over that range, and what was tried is told", async () => {
    await open("bookshelf");
    await p.fill("#source", text("bookshelf").replace("shelves: 5", "shelves: 5, from 3 to 7").replace("must hold:", "must hold:\n    no parts float"));
    const slide = p.locator("#sizes input[type=range]").nth(5);
    assert.deepEqual([await verdict(), await slide.getAttribute("min"), await slide.getAttribute("max")], ["sound", "3", "7"]);
    assert.match(await p.textContent("#rests"), /5 versions were tried/);
    await at("shelves").fill("9");
    assert.match(await p.textContent("#problems"), /"shelves" can be from 3 to 7, and is given 9/);
  });
  await t.test("a lid is opened, and shut", async () => {
    await open("keepsake-box");
    assert.equal(await verdict(), "sound");
    const picture = () => p.evaluate(() => (document.querySelector("#canvas") as HTMLCanvasElement).toDataURL());
    await p.waitForTimeout(150);
    const shut = await picture();
    await p.fill("#hinges input[type=number]", "70");
    assert.equal(await p.inputValue("#hinges input[type=range]"), "70");
    await p.waitForTimeout(150);
    assert.notEqual(await picture(), shut);
    assert.equal(await verdict(), "sound", "a slider moves what is drawn, and changes nothing in the model");
    assert.equal(await p.textContent("#clash"), "");
    await p.fill("#source", text("keepsake-box").replace("moving up", "moving down"));
    assert.equal(await p.textContent("#clash"), "Here body and lid overlap.", "the angle is kept while the text is changed");
    assert.equal(await verdict(), "not sound");
    await p.click("#shut");
    assert.equal(await p.inputValue("#hinges input[type=number]"), "0");
    assert.equal(await p.textContent("#clash"), "");
  });
  await t.test("a bracket is made in the page, and made again when it is changed", async () => {
    await open("shelf-bracket");
    const settled = (what: string) => p.waitForFunction((w: string) => document.querySelector("#verdict")!.textContent === w, what, { timeout: 15000 });
    await settled("sound");
    assert.match(await p.textContent("#rests"), /bracket was made by OpenCascade, .* Manifold made the same, and agrees to 0\.1 %/);
    const picture = () => p.evaluate(() => (document.querySelector("#canvas") as HTMLCanvasElement).toDataURL());
    await p.waitForTimeout(150);
    const thin = await picture();
    await p.fill("#sizes input[type=number]", "8");
    assert.equal(await verdict(), "sound");
    await p.waitForTimeout(150);
    assert.notEqual(await picture(), thin);
    await p.locator("#parts button", { hasText: "bracket" }).click();
    assert.match(await p.textContent("#part"), /bolt hole left.*6\.6 mm across/);
    await p.fill("#source", text("shelf-bracket").replace("front: 4 mm", "front: 40 mm"));
    assert.equal(await verdict(), "not sound");
    assert.match(await p.textContent("#problems"), /comes to where one of these sides is not whole/);
    await p.fill("#source", "model Lid\n  part lid: a box, 40 mm wide, 30 mm deep, 20 mm high\n    round the lid's left front edge: 10 mm\n    round the lid's top edges: 5 mm\n");
    assert.equal(await verdict(), "sound");
    await p.locator("#parts button", { hasText: "lid" }).click();
    const said = (await p.locator("#part p").allTextContents()).filter((t: string) => /rounded/.test(t));
    assert.deepEqual(said, ["The edge where lid's left meets lid's front is rounded: 10 mm", "4 edges are rounded by 5 mm, and the rounded corner between them: lid's top edges"]);
  });
  await t.test("an outline is told line by line, and follows its size", async () => {
    await open("tumbler");
    await p.waitForFunction(() => document.querySelector("#verdict")!.textContent === "sound", undefined, { timeout: 15000 });
    await p.locator("#parts button", { hasText: "tumbler" }).click();
    await p.fill("#sizes input[type=number]", "100");
    assert.equal(await verdict(), "sound");
    const said = await p.locator("#part p").allTextContents();
    assert.equal(said[0], "tumbler: an outline spun round, 82 mm across, 100 mm high, standing");
    assert.ok(said.includes("wall: straight, 86 mm up") && said.includes("rim: an arc, 4 mm in, with a radius of 2 mm"), said.join("\n"));
  });
  await t.test("a page that was made small says so when something round is written in it", async () => {
    await open("bookshelf");
    await p.fill("#source", "model Peg\n  part peg: a cylinder, 10 mm across, 50 mm high, standing\n");
    assert.equal(await verdict(), "cannot be made here");
    assert.match(await p.textContent("#problems"), /made without the engine for round shapes.*make a new page from it with "view"/);
    await p.fill("#source", text("bookshelf"));
    assert.equal(await verdict(), "sound");
  });
  await t.test("whose left is told", async () => {
    await open("armchair");
    assert.match(await p.textContent("#rests"), /Left and right are its own/);
    await p.locator("#parts button", { hasText: "right arm" }).click();
    assert.match(await p.textContent("#part"), /0 mm from the right/);
  });
  assert.deepEqual(wrong, []);
});
