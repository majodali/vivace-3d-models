// The page: the text and the sizes on one side, the model on the other. The tool itself
// runs here, so what is shown is worked out again at every change.

import { check, type Checked, type Report, sayBox, sayOverall, sayShape, wanted } from "../check.ts";
import type { Engines } from "../engines/engine.ts";
import { own } from "../engines/own.ts";
import { Fraction } from "../fraction.ts";
import { type Angles, roundTurned } from "../motion.ts";
import type { Problem } from "../outline.ts";
import { type Change, type Definition, read } from "../read.ts";
import { listed, sayPlace, sayTerm } from "../sentence.ts";
import { drawnLines, percent } from "../tell.ts";
import { notLookedAt } from "../unasked.ts";
import { readAmount, say } from "../units.ts";
import { axes, endOf } from "../work.ts";
import { type Box, longs, round } from "../solids.ts";
import { skin } from "./skin.ts";
import { type From, Space, type V } from "./space.ts";

/** Whether the engines for round things are in this page. */
declare const FULL: boolean;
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
/** How far each hinge is turned on the page. It changes what is drawn, and not the model. */
let angles: Angles = {};
let lit: number[] = [];
let sizesShown = "";
let hingesShown = "";
let report: Report | undefined;
let asWritten: Report | undefined;
let engines: Engines = {};
let coming: Promise<void> | undefined;

source.value = window.model.source;
source.addEventListener("input", () => { changes = []; readText(); });
picker.addEventListener("change", () => { name = picker.value; changes = []; angles = {}; asWritten = undefined; choose(undefined); work(); space.look("corner"); });
$("shut").addEventListener("click", () => { angles = {}; hingesShown = ""; showHinges(); draw(); });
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
    $("not").textContent = "";
    $("unasked").hidden = true;
    tellVerdict("cannot be read", f.problems);
    notTested();
  } else work();
}

/** Unpacks the engines that are in the page, which takes about a second, once. */
async function unpack(): Promise<void> {
  if (!FULL) return;
  const wasm = async (id: string): Promise<Uint8Array> => {
    const packed = Uint8Array.from(atob($(id).textContent!), (c) => c.charCodeAt(0));
    return new Uint8Array(await new Response(new Blob([packed]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer());
  };
  const [{ opencascade }, { manifold }] = await Promise.all([import("../engines/opencascade.ts"), import("../engines/manifold.ts")]);
  engines = { full: await opencascade(await wasm("full")), second: await manifold(256, await wasm("second")) };
}
/** There is something round in the text, and not yet an engine to make it. */
function waiting(): void {
  report = undefined;
  $("not").textContent = "";
  $("unasked").hidden = true;
  notTested();
  if (FULL) {
    tellVerdict("cannot be read", []);
    $("verdict").textContent = "getting ready";
    $("stale").textContent = "The engine for round shapes is being unpacked.";
    coming ??= unpack().then(() => { readText(); space.look("corner"); }, (e) => { tellVerdict("cannot be read", [{ text: `The engine for round shapes cannot run in this browser: ${e instanceof Error ? e.message : e}`, at: [] }]); $("verdict").textContent = "cannot be made here"; });
  } else {
    tellVerdict("cannot be read", [{ text: `This page was made without the engine for round shapes, to be small. Save the text, and make a new page from it with "view".`, at: [] }]);
    $("verdict").textContent = "cannot be made here";
  }
}

function work(): void {
  if (!engines.full && wanted(models).full) return waiting();
  report = check(models, name, changes, engines);
  // over its ranges a model is tried many times, and as written it is the same until the text changes
  if (!changes.length) asWritten = report;
  else if (!asWritten) asWritten = check(models, name, [], engines);
  tellVerdict(report.verdict, report.problems);
  showSizes();
  const not = report.unasked;
  $("unasked").hidden = !not;
  const told = (what: string, ask: string) => el("li", {}, `${what} `, el("span", { className: "soft", textContent: `(${ask})` }));
  $("looks").replaceChildren(...(not?.looks ?? []).map((l) => told(l.what, `ask: ${l.ask}`)),
    ...(not?.limits.length ? [el("li", { className: "soft", textContent: `${not.looks.length ? "Nor this, as it" : "This"} needs a number from you:` })] : []), ...(not?.limits ?? []).map((l) => told(l.what, l.ask)));
  $("not").textContent = report.verdict === "sound" && not ? notLookedAt(not) : "";
  if (report.worked) list("checks", report.mustHold, "The text asks nothing.");
  else notTested();
  if (asWritten.worked) list("says", [...asWritten.expected, ...asWritten.refused.map((c) => ({ ...c, text: `refused ${c.text}` }))], "The text says nothing more.");
  showParts();
  showHinges();
  draw();
  const w = report.worked;
  if (w) {
    const mine = report.model!.left === "its own";
    $("rests").textContent = `${w.relations} relation${w.relations === 1 ? "" : "s"}, worked out exactly.${w.near.length ? ` How far ${listed(w.near)} bulge${w.near.length > 1 ? "" : "s"} is right to 12 digits.` : ""} Overall ${sayOverall(w, "mm")}${report.mass ? `, ${say(report.mass, "kg")}` : ""}. Left and right are ${mine ? "its own" : "as you face it"}. The colours are the viewer's.${report.made ? ` ${listed(report.made.parts)} ${report.made.parts.length > 1 ? "were" : "was"} made by ${report.made.by}, and a volume is right to about one part in a million.${report.made.second ? ` ${report.made.second.name} made the same, and agrees to ${percent(report.made.second.within)}.` : ""}` : ""}${report.ranges ? ` ${report.ranges.tried} versions were tried over the ranges given: ${report.ranges.how}.` : ""}`;
  }
}

function ends(b: Box): { from: V; to: V } {
  return { from: axes.map((x) => b[x][0].toNumber()) as V, to: axes.map((x) => b[x][1].toNumber()) as V };
}

/** Everything where the hinges on the page have taken it. */
function draw(): void {
  const w = report?.worked;
  if (!w) return;
  const at = [...new Set(w.parts.map((p) => p.part.at))];
  const { motion } = report!;
  const turns = motion?.turns(angles) ?? (() => undefined);
  const around = (a: Angles) => !motion?.hinges.length ? w.overall : roundTurned(w.parts.map((p) => ({ solid: p.solid, turn: motion.turns(a)(p.part.name) })));
  const now = around(angles);
  // the camera stands back far enough for all that each hinge can do
  const reach = round([w.overall, ...(motion?.hinges ?? []).flatMap((h) => Array.from({ length: 9 }, (_, i) => around({ [h.called]: h.from.add(h.to.sub(h.from).mul(new Fraction(BigInt(i), 8n))) })))]);
  const moved = Object.values(angles).some((a) => !a.isZero());
  const clashes = moved ? w.parts.flatMap((a, i) => w.parts.slice(i + 1).flatMap((b) => (own.into({ solid: a.solid, turn: turns(a.part.name) }, { solid: b.solid, turn: turns(b.part.name) }) ? [[a.part.name, b.part.name]] : []))) : [];
  $("clash").textContent = clashes.length ? `Here ${clashes.slice(0, 3).map((c) => c.join(" and ")).join(", ")}${clashes.length > 3 ? ` and ${clashes.length - 3} more pairs` : ""} overlap.` : "";
  space.show({
    parts: w.parts.filter((p) => longs(p.box).every((l) => l.sign() > 0)).map((p) => { // one with no size is told as a problem
      const turn = turns(p.part.name);
      const { from, to } = ends(p.box);
      return {
        name: p.part.name, group: at.indexOf(p.part.at), clash: clashes.flat().includes(p.part.name),
        skin: p.solid.ball ? { middle: from.map((f, i) => (f + to[i]!) / 2) as V, radius: (to[0] - from[0]) / 2 } : p.solid.curved ? engines.full!.skin(p.solid) : skin(p.solid),
        turn: turn && [...turn.m.flatMap((row, i) => [...row, turn.t[i]!].map((x) => x.toNumber())), 0, 0, 0, 1],
      };
    }),
    wrong: moved ? [] : report!.problems.flatMap((p) => p.shared ?? []).map(ends), reach: ends(reach),
    rightIsGreater: endOf("right", report!.model!.left) === 1,
    sizes: longs(now).map((l) => (l.decimal().exact ? say(l, "mm") : `${l.decimal(1).text} mm`)) as [string, string, string],
  });
}

function showHinges(): void {
  const hinges = report?.motion?.hinges ?? [];
  $("turning").hidden = !hinges.length;
  for (const called of Object.keys(angles)) if (!hinges.some((h) => h.called === called)) delete angles[called];
  const what = JSON.stringify([name, ...hinges.map((h) => [h.called, `${h.from.toNumber()} ${h.to.toNumber()}`])]);
  $("shut").hidden = !Object.values(angles).some((a) => !a.isZero());
  if (what === hingesShown) return;
  hingesShown = what;
  $("hinges").replaceChildren(...hinges.flatMap((h, i): Node[] => {
    const now = String(angles[h.called]?.toNumber() ?? 0);
    const limit = { min: String(h.from.toNumber()), max: String(h.to.toNumber()), step: "1", value: now };
    const slide = el("input", { type: "range", ...limit, id: `turn-${i}` });
    slide.setAttribute("aria-label", h.called);
    const type = el("input", { type: "number", ...limit, id: `angle-${i}` });
    const set = (value: string) => {
      const to = Fraction.read(value);
      if (!to || to.compare(h.from) < 0 || to.compare(h.to) > 0) return;
      angles = { ...angles, [h.called]: to };
      $("shut").hidden = !Object.values(angles).some((a) => !a.isZero());
      draw();
    };
    slide.addEventListener("input", () => { type.value = slide.value; set(slide.value); });
    type.addEventListener("input", () => { slide.value = type.value; set(type.value); });
    return [el("label", { htmlFor: `angle-${i}`, textContent: h.called }), slide, type, el("span", { className: "unit", textContent: "°" })];
  }));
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
  const long = p.part.plain ? sayShape(p.shapes[0]!.shape, p.box) : sayBox(p.box, "mm");
  const step = (s: (typeof p.part.steps)[number], i: number): string[] => {
    if (s.do === "round") { // of several edges it is told how many there were, once it is made
      const told = (report!.rounded ?? []).filter((x) => x.part === p.part.name && x.step === i).map((x) => `${x.text[0]!.toUpperCase()}${x.text.slice(1)}`);
      if (s.said) return told.length ? told : [`${s.said[0]!.toUpperCase()}${s.said.slice(1)} are rounded: ${sayTerm(s.by)}`];
      return [`The edge where ${sayPlace(s.edges[0]!.a)} meets ${sayPlace(s.edges[0]!.b)} is rounded: ${sayTerm(s.by)}`, ...told];
    }
    const placed = p.shapes.find((x) => x.shape === s.shape)!;
    const { shape, box } = placed;
    return [`${{ start: `It starts with ${shape.name}`, add: `${shape.name} is added`, keep: `It is kept within ${shape.name}`, cut: `${shape.name} is cut from it` }[s.do]}: ${sayShape(shape, box)}`, ...drawnLines(placed)];
  };
  const first = endOf("left", report!.model!.left) === 0 ? "left" : "right";
  const from = [`${say(p.box.x[0], "mm")} from the ${first}`, `${say(p.box.y[0], "mm")} from the front`, `${say(p.box.z[0], "mm")} up`].join(", ");
  $("part").replaceChildren(
    el("p", {}, `${p.part.name}: ${long}`), el("p", { className: "soft" }, from),
    ...(p.part.plain ? drawnLines(p.shapes[0]!).map((text) => el("p", { className: "soft" }, text)) : []),
    ...p.part.steps.flatMap((s, i) => (p.part.plain && !i ? [] : step(s, i))).map((text) => el("p", { className: "soft" }, text)),
    ...(report!.inPieces ?? []).filter((x) => x.part === p.part.name).map((x) => el("p", {}, `It is in ${x.pieces} separate pieces.`)),
    ...(p.part.madeOf ? [el("p", { className: "soft" }, p.part.madeOf.name)] : []), el("p", { className: "soft" }, "settled by ", ...where(p.from)));
}

function choose(n: string | undefined): void {
  space.choose(n);
  lit = report?.worked?.parts.find((p) => p.part.name === n)?.from ?? [];
  showParts();
  showLines();
}
