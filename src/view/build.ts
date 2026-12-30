// One page with everything in it: the text, the tool and the viewer.

import { build } from "esbuild";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const here = (name: string): string => fileURLToPath(new URL(name, import.meta.url));
const escaped = (text: string): string => text.replace(/&/g, "&amp;").replace(/</g, "&lt;");

export async function page(source: string, name: string): Promise<string> {
  const { outputFiles } = await build({
    entryPoints: [here("page.ts")], bundle: true, minify: true, write: false, format: "iife", target: "es2022", legalComments: "inline", logLevel: "silent",
  });
  const script = outputFiles[0]!.text.replace(/<\/script/g, "<\\/script");
  const data = JSON.stringify({ source, name }).replace(/</g, "\\u003c");
  const parts: Record<string, string> = { TITLE: escaped(name), STYLE: readFileSync(here("page.css"), "utf8"), DATA: data, SCRIPT: script };
  return readFileSync(here("page.html"), "utf8").replace(/%(TITLE|STYLE|DATA|SCRIPT)%/g, (_, k: string) => parts[k]!);
}
