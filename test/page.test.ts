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
  await t.test("whose left is told", async () => {
    await open("armchair");
    assert.match(await p.textContent("#rests"), /Left and right are its own/);
    await p.locator("#parts button", { hasText: "right arm" }).click();
    assert.match(await p.textContent("#part"), /0 mm from the right/);
  });
  assert.deepEqual(wrong, []);
});
