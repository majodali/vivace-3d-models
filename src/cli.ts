// node src/cli.ts check FILE [MODEL] [--with "height: 900 mm"]... [--at "lid angle 45°"]... [--parts]
// node src/cli.ts view FILE [-o PAGE.html]
//
// Exit code: 0 when everything is as the file says, 1 when something is not, 2 when the
// file or the command cannot be read.

import { readFileSync, writeFileSync } from "node:fs";
import { basename } from "node:path";
import { check, wanted } from "./check.ts";
import type { Engines } from "./engines/engine.ts";
import { type Change, read } from "./read.ts";
import { asSaid, problem, tell } from "./tell.ts";
import type { Angles } from "./motion.ts";
import { readAmount, say } from "./units.ts";

const usage = `node src/cli.ts check FILE [MODEL] [--with "SIZE: AMOUNT"]... [--at "HINGE ANGLE"]... [--parts]
node src/cli.ts view FILE [-o PAGE.html]`;

function stop(text: string): never {
  console.error(text);
  process.exit(2);
}

const [command, file, ...rest] = process.argv.slice(2);
if (!file || (command !== "check" && command !== "view")) stop(usage);

let source: string;
try {
  source = readFileSync(file, "utf8");
} catch {
  stop(`There is no file ${file} that can be read.`);
}

if (command === "view") {
  const at = rest.indexOf("-o");
  const out = at >= 0 ? rest[at + 1] : basename(file).replace(/\.3d$/, "") + ".html";
  if (!out || rest.length > (at >= 0 ? 2 : 0)) stop(usage);
  const { page } = await import("./view/build.ts");
  writeFileSync(out, await page(source, basename(file)));
  console.log(`${out} was written. It needs nothing else, and works without a network.`);
} else {
  const changes: Change[] = [];
  const angles: Angles = {};
  let only: string | undefined;
  let parts = false;
  for (let i = 0; i < rest.length; i++) {
    if (rest[i] === "--parts") {
      parts = true;
      continue;
    }
    if (rest[i] === "--at") {
      const m = /^(.+?):? (\S+(?:°| degrees))$/.exec(rest[++i] ?? "");
      const to = m && readAmount(m[2]!.split(" "));
      if (!m || !to) stop(`"${rest[i] ?? ""}" is not an angle. Write --at "lid angle 45°".`);
      angles[m[1]!] = to.value;
      continue;
    }
    if (rest[i] !== "--with") {
      if (only) stop(usage);
      only = rest[i];
      continue;
    }
    const m = /^([^:]+):\s*(.+)$/.exec(rest[++i] ?? "");
    const to = m && readAmount(m[2]!.split(/\s+/));
    if (!m || !to) stop(`"${rest[i] ?? ""}" is not a change. Write --with "height: 900 mm".`);
    changes.push({ size: m[1]!, to, at: 0 });
  }
  const { models, problems } = read(source);
  if (problems.length) {
    console.log([`${file}: cannot be read`, "", "Problems", ...problems.sort((a, b) => a.at[0]! - b.at[0]!).map(problem)].join("\n"));
    process.exit(2);
  }
  if (only && !models.some((m) => m.name === only)) stop(`There is no model called "${only}" in ${file}. It has ${models.map((m) => m.name).join(", ")}.${changes.length ? ` If "${only}" belongs to a change, put the whole change in quotes: --with "height: 900 mm".` : ""}`);
  if ((changes.length || Object.keys(angles).length) && !only) only = models[0]!.name;
  // what turns is looked at by a second engine as well, and so is what only a full one can make
  const want = wanted(models);
  const engines: Engines = {
    ...(want.second ? { second: await (await import("./engines/manifold.ts")).manifold() } : {}),
    ...(want.full ? { full: await (await import("./engines/opencascade.ts")).opencascade() } : {}),
  };
  const reports = (only ? [only] : models.map((m) => m.name)).map((name) => check(models, name, changes, engines));
  for (const r of reports) for (const [called, a] of Object.entries(angles)) {
    const h = r.motion?.hinges.find((h) => h.called === called);
    if (r.motion && !h) stop(`${r.name} has no hinge angle called "${called}". It has ${r.motion.hinges.map((h) => h.called).join(", ") || "none"}.`);
    if (h && (a.compare(h.from) < 0 || a.compare(h.to) > 0)) stop(`${called} goes from ${say(h.from, "°")} to ${say(h.to, "°")}, so it is never ${say(a, "°")}.`);
  }
  const posed = Object.keys(angles).length ? angles : undefined;
  console.log(reports.map((r) => tell(r, source, parts || !!posed, posed)).join("\n\n\n"));
  process.exitCode = reports.some((r) => r.verdict === "cannot be read") ? 2 : reports.every(asSaid) ? 0 : 1;
}
