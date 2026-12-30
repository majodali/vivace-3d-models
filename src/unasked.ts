// What was not looked at, because the model does not ask for it (G18, G20). It changes no verdict.

import type { Model } from "./build.ts";
import type { Term } from "./sentence.ts";
import { say } from "./units.ts";
import { listed } from "./work.ts";

export interface Unasked {
  /** What can only be so or not, and how to ask for it, if this version can be asked. */
  looks: { what: string; ask?: string }[];
  /** What needs a number, which only the author can give. */
  limits: { what: string; ask: string }[];
}

export function unasked(m: Model): Unasked {
  const said = [...m.mustHold, ...m.expect.flatMap((e) => ("sentence" in e ? [e] : []))];
  const forms = new Set(said.map((r) => r.sentence.form));
  const terms = said.flatMap(({ sentence: s }): Term["is"][] => (s.form === "compare" ? [s.a.is, s.b.is] : []));
  const looks: Unasked["looks"] = [];

  const hinges = m.parts.flatMap((p) => (p.joint?.hinge ? [p.joint.hinge] : []));
  for (const h of hinges) {
    const asked = said.flatMap((r) => (r.sentence.form === "no overlap" && r.pose?.called === h.called ? [r.pose] : []));
    if (asked.some((p) => !p.angle)) continue;
    const but = asked.length ? `, other than at ${listed(asked.map((p) => say(p.angle!, "°")))}` : "";
    looks.push({ what: `whether parts overlap as ${h.called} goes from ${say(h.from, "°")} to ${say(h.to, "°")}${but}`, ask: `no parts overlap, at every ${h.called}` });
  }
  if (hinges.length > 1) looks.push({ what: "whether parts overlap with more than one hinge turned" });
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
