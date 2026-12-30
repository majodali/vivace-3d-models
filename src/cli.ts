// node src/cli.ts check FILE [MODEL] [--with "height: 900 mm"]... [--parts]
// node src/cli.ts view FILE [-o PAGE.html]
//
// Exit code: 0 when everything is as the file says, 1 when something is not, 2 when the
// file or the command cannot be read.

import { readFileSync, writeFileSync } from "node:fs";
import { basename } from "node:path";
import { check } from "./check.ts";
import { type Change, read } from "./read.ts";
import { asSaid, problem, tell } from "./tell.ts";
import { readAmount } from "./units.ts";

const usage = `node src/cli.ts check FILE [MODEL] [--with "SIZE: AMOUNT"]... [--parts]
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
  let only: string | undefined;
  let parts = false;
  for (let i = 0; i < rest.length; i++) {
    if (rest[i] === "--parts") {
      parts = true;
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
  if (changes.length && !only) only = models[0]!.name;
  // what turns is looked at by a second engine as well
  const second = models.some((m) => m.parts.some((p) => p.joints.some((j) => j.hinge))) ? await (await import("./engines/manifold.ts")).manifold() : undefined;
  const reports = (only ? [only] : models.map((m) => m.name)).map((name) => check(models, name, changes, second));
  console.log(reports.map((r) => tell(r, source, parts)).join("\n\n\n"));
  process.exitCode = reports.some((r) => r.verdict === "cannot be read") ? 2 : reports.every(asSaid) ? 0 : 1;
}
