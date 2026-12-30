// The page: the text and the sizes on one side, the model on the other. The tool itself
// runs here, so what is shown is worked out again at every change.

import { check, type Checked, type Report, sayOverall } from "../check.ts";
import { Fraction } from "../fraction.ts";
import type { Problem } from "../outline.ts";
import { type Change, type Definition, read } from "../read.ts";
import { readAmount, say } from "../units.ts";
import { axes, endOf } from "../work.ts";
import { type From, Space } from "./space.ts";

declare global { interface Window { model: { source: string; name: string } } }

const $ = <E extends HTMLElement>(id: string): E => document.getElementById(id) as E;
const el = <K extends keyof HTMLElementTagNameMap>(tag: K, set: Record<string, string | boolean> = {}, ...inside: (Node | string)[]): HTMLElementTagNameMap[K] => {
  const e = document.createElement(tag);
  Object.assign(e, set);
  e.append(...inside);
  return e;
};

const space = new Space($<HTMLCanvasElement>("canvas"));
const source = $<HTMLTextAreaElement>("source");
const picker = $<HTMLSelectElement>("model");
let models: Definition[] = [];
let name = "";
let changes: Change[] = [];
let lit: number[] = [];
let report: Report | undefined;
let asWritten: Report | undefined;

source.value = window.model.source;
source.addEventListener("input", () => { changes = []; readText(); });
picker.addEventListener("change", () => { name = picker.value; changes = []; asWritten = undefined; choose(undefined); work(); space.look("corner"); });
$("reset").addEventListener("click", () => { changes = []; sizesShown = ""; work(); });
document.querySelectorAll<HTMLButtonElement>("#tools button").forEach((b) => b.addEventListener("click", () => space.look(b.dataset.from as From)));
space.onChoose = (n) => choose(n === space.chosen ? undefined : n);
readText();
space.look("corner");

function readText(): void {
  const f = read(source.value);
  models = f.models;
  if (!models.some((m) => m.name === name)) name = models[0]?.name ?? "";
  picker.replaceChildren(...models.map((m) => el("option", { value: m.name, textContent: m.name, selected: m.name === name })));
  sizesShown = "";
  asWritten = undefined;
  if (f.problems.length || !name) {
    report = undefined;
    tellVerdict("cannot be read", f.problems);
    notTested();
  } else work();
}

function work(): void {
  report = check(models, name, changes);
  // over its ranges a model is tried many times, and as written it is the same until the text changes
  if (!changes.length) asWritten = report;
  else if (!asWritten) asWritten = check(models, name);
  tellVerdict(report.verdict, report.problems);
  showSizes();
  if (report.worked) list("checks", report.mustHold, "The text asks nothing.");
  else notTested();
  if (asWritten.worked) list("says", [...asWritten.expected, ...asWritten.refused.map((c) => ({ ...c, text: `refused ${c.text}` }))], "The text says nothing more.");
  showParts();
  const w = report.worked;
  if (w) {
    const at = [...new Set(w.parts.map((p) => p.part.at))];
    space.show({
      boxes: w.parts.map((p) => ({
        name: p.part.name, group: at.indexOf(p.part.at), 
        from: axes.map((x) => p.box[x][0].toNumber()) as [number, number, number], to: axes.map((x) => p.box[x][1].toNumber()) as [number, number, number],
      })),
      wrong: report.problems.flatMap((p) => p.shared ?? []).map((b) => ({ from: axes.map((x) => b[x][0].toNumber()) as [number, number, number], to: axes.map((x) => b[x][1].toNumber()) as [number, number, number] })),
      rightIsGreater: endOf("right", report.model!.left) === 1,
      sizes: axes.map((x) => say(w.overall[x][1].sub(w.overall[x][0]), "mm").replace("about ", "")) as [string, string, string],
    });
    const own = report.model!.left === "its own";
    $("rests").textContent = `${w.relations} relations, worked out exactly. Overall ${sayOverall(w, "mm")}${report.mass ? `, ${say(report.mass, "kg")}` : ""}. Left and right are ${own ? "its own" : "as you face it"}. The colours are the viewer's.${report.ranges ? ` ${report.ranges.tried} versions were tried over the ranges given: ${report.ranges.how}.` : ""}`;
  }
}

function notTested(): void {
  $("rests").textContent = "";
  for (const id of ["checks", "says"]) list(id, [], "Not tested, because this cannot be worked out.");
}

function tellVerdict(verdict: Report["verdict"], problems: Problem[]): void {
  $("verdict").textContent = verdict;
  $("verdict").className = verdict === "sound" ? "sound" : "";
  $("problems").hidden = !problems.length;
  $("problems").replaceChildren(...problems.map((p) => el("li", {}, p.text, " ", ...where(p.at))));
  const drawn = report?.worked;
  $("stale").hidden = !!drawn;
  document.body.className = drawn ? "" : report ? "stale" : "stale unread";
  $("sizes").inert = !report;
  $("stale").textContent = "This cannot be worked out, so the last one that could is still drawn.";
  lit = problems.flatMap((p) => p.at);
  showLines(new Set(lit));
}

/** The lines something came from, as a link that lights them up. */
function where(at: number[]): Node[] {
  const ls = [...new Set(at)].filter((l) => l > 0);
  if (!ls.length) return [];
  const a = el("a", { className: "at", textContent: `line${ls.length > 1 ? "s" : ""} ${ls.join(", ")}`, href: "#text" });
  a.addEventListener("click", (e) => { e.preventDefault(); lit = ls; showLines(); $("lines").children[ls[0]! - 1]?.scrollIntoView({ block: "center" }); });
  return [a];
}

function showLines(wrong?: Set<number>): void {
  const old = [...$("lines").children].flatMap((c, i) => (c.classList.contains("wrong") ? [i + 1] : []));
  const bad = wrong ?? new Set(old);
  $("lines").replaceChildren(...source.value.split("\n").map((text, i) =>
    el("span", { textContent: text || " ", className: `${lit.includes(i + 1) ? "lit" : ""} ${bad.has(i + 1) ? "wrong" : ""}` })));
}

let sizesShown = "";
function showSizes(): void {
  const sizes = report?.model?.sizes;
  if (!sizes) return;
  const written = asWritten?.model?.sizes ?? sizes;
  const what = `${name}|${sizes.map((s) => s.name).join("|")}`;
  if (what !== sizesShown) {
    sizesShown = what;
    $("sizes").replaceChildren(...sizes.flatMap((s, i): Node[] => {
      if (!s.given) return [el("span", { className: "name", textContent: s.name }), el("span", { className: "out", id: `out-${i}` }), el("span")];
      const unit = s.given.unit;
      const number = (v: Fraction) => +say(v, unit).split(" ").find((x) => /\d/.test(x))!;
      const now = number(s.given.value);
      const count = s.given.kind === "count";
      const step = count ? 1 : 10 ** Math.min(0, Math.floor(Math.log10(now)) - 1) || 1;
      const slide = el("input", { type: "range", min: String(s.range ? number(s.range[0].value) : count ? 1 : Math.max(step, Math.round((now * 0.2) / step) * step)), max: String(s.range ? number(s.range[1].value) : count ? now * 2 + 2 : Math.round((now * 2) / step) * step), step: String(step), value: String(now), id: `slide-${i}` });
      slide.setAttribute("aria-label", s.name);
      const type = el("input", { type: "number", step: String(step), value: String(now), id: `type-${i}` });
      const set = (value: string) => {
        const to = readAmount(unit ? [value, unit] : [value]);
        if (!to) return;
        const same = Fraction.read(value)?.compare(Fraction.read(String(now))!) === 0;
        changes = changes.filter((c) => c.size !== s.name);
        if (!same) changes.push({ size: s.name, to, at: 0 });
        work();
      };
      slide.addEventListener("input", () => { type.value = slide.value; set(slide.value); });
      type.addEventListener("input", () => { slide.value = type.value; set(type.value); });
      return [el("label", { htmlFor: `type-${i}`, textContent: s.name, id: `name-${i}` }), slide, type, el("span", { className: "unit", textContent: unit })];
    }));
  }
  sizes.forEach((s, i) => {
    const out = document.getElementById(`out-${i}`);
    const found = report?.worked?.sizes[i];
    if (out) out.replaceChildren(found ? `${say(found.value, found.unit)} ` : "not settled ", ...(found ? [Object.assign(where(found.from)[0] as HTMLAnchorElement, { textContent: "why" })] : []));
    document.getElementById(`name-${i}`)?.classList.toggle("changed", changes.some((c) => c.size === written[i]!.name));
  });
  $("reset").hidden = !changes.length;
}

function list(id: string, all: Checked[], none: string): void {
  $(id).replaceChildren(...(all.length ? all : []).map((c) =>
    el("li", { className: c.holds ? "yes" : "no" }, el("span", {}, c.text, ...(c.because && !c.text.startsWith("refused") ? [el("span", { className: "soft", textContent: `because ${c.because}` })] : []),
      ...(c.holds ? [] : [el("span", { className: "soft", textContent: `${c.found} ` }, ...where([c.at]))])))));
  if (!all.length) $(id).replaceChildren(el("li", { className: "soft", textContent: none, style: "display: block" }));
}

function showParts(): void {
  const parts = report?.worked?.parts;
  if (!parts) return;
  if (space.chosen && !parts.some((p) => p.part.name === space.chosen)) space.chosen = undefined;
  const bad = new Set(report!.problems.flatMap((p) => p.parts ?? []));
  $("parts").replaceChildren(...parts.map((p) => {
    const b = el("button", { type: "button", textContent: p.part.name, className: bad.has(p.part.name) ? "bad" : "" });
    b.setAttribute("aria-pressed", String(p.part.name === space.chosen));
    b.addEventListener("click", () => choose(p.part.name === space.chosen ? undefined : p.part.name));
    return b;
  }));
  const p = parts.find((p) => p.part.name === space.chosen);
  $("part").hidden = !p;
  if (!p) return;
  const long = axes.map((x, i) => `${say(p.box[x][1].sub(p.box[x][0]), "mm")} ${["wide", "deep", "high"][i]}`).join(", ");
  const first = endOf("left", report!.model!.left) === 0 ? "left" : "right";
  const from = [`${say(p.box.x[0], "mm")} from the ${first}`, `${say(p.box.y[0], "mm")} from the front`, `${say(p.box.z[0], "mm")} up`].join(", ");
  $("part").replaceChildren(
    el("p", {}, `${p.part.name}: ${long}`), el("p", { className: "soft" }, from),
    ...(p.part.madeOf ? [el("p", { className: "soft" }, p.part.madeOf.name)] : []), el("p", { className: "soft" }, "settled by ", ...where(p.from)));
}

function choose(n: string | undefined): void {
  space.choose(n);
  lit = report?.worked?.parts.find((p) => p.part.name === n)?.from ?? [];
  showParts();
  showLines();
}
