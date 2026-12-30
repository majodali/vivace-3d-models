// What was not looked at, because the model does not ask for it (G18, G20). It changes no verdict.

import type { Model } from "./build.ts";
import { listed as allOf, type Term } from "./sentence.ts";
import { say } from "./units.ts";
import { listed } from "./work.ts";

export interface Unasked {
  /** What can only be so or not, and how to ask for it. */
  looks: { what: string; ask: string }[];
  /** What needs a number, which only the author can give. */
  limits: { what: string; ask: string }[];
}

export function unasked(m: Model): Unasked {
  const said = [...m.mustHold, ...m.expect.flatMap((e) => ("sentence" in e ? [e] : []))];
  const forms = new Set(said.map((r) => r.sentence.form));
  const terms = said.flatMap(({ sentence: s }): Term["is"][] => (s.form === "compare" ? [s.a.is, s.b.is] : []));
  const looks: Unasked["looks"] = [];

  const hinges = m.parts.flatMap((p) => (p.joint?.hinge ? [p.joint.hinge] : []));
  const poses = said.flatMap((r) => (r.sentence.form === "no overlap" && r.pose ? [r.pose] : []));
  const every = poses.filter((p) => !p.angle).map((p) => p.called);
  if (hinges.length && !every.some((names) => hinges.every((h) => names.includes(h.called)))) {
    const names = hinges.map((h) => h.called);
    const [one] = hinges;
    const at = poses.flatMap((p) => (p.angle ? [say(p.angle, "°")] : []));
    looks.push({
      what: hinges.length < 2 ? `whether parts overlap as ${one!.called} goes from ${say(one!.from, "°")} to ${say(one!.to, "°")}${at.length ? `, other than at ${listed(at)}` : ""}`
        : `whether parts overlap as ${listed(names)} turn${names.every((n) => every.some((e) => e.includes(n))) ? " together" : ", alone or together"}`,
      ask: `no parts overlap, at every ${allOf(names)}`,
    });
  }
  if (m.parts.length > 1 && !forms.has("no float")) looks.push({ what: "whether any part floats", ask: "no parts float" });

  const fixed = m.sizes.filter((s) => s.given && !s.range).map((s) => s.name);
  const free = [
    ...(terms.includes("overall") || m.expect.some((e) => !("sentence" in e)) ? [] : ["the overall size"]),
    ...(terms.includes("mass") || !m.parts.every((p) => p.madeOf) ? [] : ["mass"]),
    ...(forms.has("long") ? [] : ["the size of a part"]),
    ...(m.parts.length < 2 || ["away", "apart", "beyond"].some((f) => forms.has(f as "away")) ? [] : ["the distance between parts"]),
  ];
  return {
    looks,
    limits: [
      ...(fixed.length ? [{ what: `${listed(fixed)} at other values than ${fixed.length > 1 ? "those" : "the one"} written`, ask: `give ${fixed.length > 1 ? "one" : "it"} a range` }] : []),
      ...(free.length ? [{ what: `whether ${listed(free)} ${free.length > 1 ? "are" : "is"} as you want`, ask: "give a limit" }] : []),
    ],
  };
}
export const notLookedAt = (u: Unasked): string => (u.looks.length ? `${u.looks.length} thing${u.looks.length > 1 ? "s were" : " was"} not looked at` : "");
