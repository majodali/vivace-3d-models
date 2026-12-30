// One page with everything in it: the text, the tool and the viewer. And, if the model has
// something round in it, the engine that makes that, which is far larger than all the rest,
// and the one that it is held against.

import { build } from "esbuild";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";
import { wanted } from "../check.ts";
import { read } from "../read.ts";

const here = (name: string): string => fileURLToPath(new URL(name, import.meta.url));
const escaped = (text: string): string => text.replace(/&/g, "&amp;").replace(/</g, "&lt;");

/** The two engines as text, each with the license that it comes under and has to be given along with. */
function engines(): string {
  const find = (what: string): string => fileURLToPath(import.meta.resolve(what));
  const block = (id: string, wasm: string, license: string, notice: string) =>
    `<script type="text/plain" id="${id}-license">${escaped(`${notice} It is the block with the id "${id}", and another build can be put in its place.\n\n${readFileSync(license, "utf8")}`)}</script>\n<script type="text/plain" id="${id}">${gzipSync(readFileSync(wasm), { level: 9 }).toString("base64")}</script>\n`;
  const [full, second] = [find("replicad-opencascadejs/wasm"), join(dirname(find("manifold-3d")), "manifold.wasm")];
  return block("full", full, join(dirname(full), "../LICENSE"), "OpenCascade (https://github.com/Open-Cascade-SAS/OCCT), as built for replicad (https://github.com/sgenoud/replicad), is under the GNU Lesser General Public License, version 2.1.")
    + block("second", second, join(dirname(second), "LICENSE"), "Manifold (https://github.com/elalish/manifold) is under the Apache License, version 2.0.");
}

export async function page(source: string, name: string): Promise<string> {
  const { full } = wanted(read(source).models);
  const { outputFiles } = await build({
    entryPoints: [here("page.ts")], bundle: true, minify: true, write: false, format: "iife", target: "es2022", legalComments: "inline", logLevel: "silent",
    // an engine's loader asks for its own address, and has none in a page. It is not used, as it is handed its file
    define: { FULL: String(full), "import.meta.url": '"file:///"' }, external: ["node:module"],
  });
  const script = outputFiles[0]!.text.replace(/<\/script/g, "<\\/script");
  const data = JSON.stringify({ source, name }).replace(/</g, "\\u003c");
  const parts: Record<string, string> = { TITLE: escaped(name), STYLE: readFileSync(here("page.css"), "utf8"), DATA: data, SCRIPT: script, ENGINES: full ? engines() : "" };
  return readFileSync(here("page.html"), "utf8").replace(/%(TITLE|STYLE|DATA|SCRIPT|ENGINES)%/g, (_, k: string) => parts[k]!);
}
