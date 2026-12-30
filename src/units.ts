// Amounts: a number and what it is a number of. Lengths are held in mm, areas in mm2,
// volumes in mm3, masses in kg, densities in kg/m3, angles in degrees.

import { Fraction } from "./fraction.ts";

export type Kind = "length" | "area" | "volume" | "mass" | "density" | "angle" | "count";

export interface Amount {
  kind: Kind;
  value: Fraction;
  /** The unit it was written in, to answer in the same one. */
  unit: string;
  /** Half of the last digit written: 412.5 is said of 412.46, and not of 412.4. */
  within: Fraction;
}

const ten = (power: number): Fraction =>
  power >= 0 ? new Fraction(10n ** BigInt(power)) : new Fraction(1n, 10n ** BigInt(-power));

const units: Record<string, [Kind, Fraction]> = {
  pm: ["length", ten(-9)], nm: ["length", ten(-6)], "µm": ["length", ten(-3)], mm: ["length", ten(0)],
  cm: ["length", ten(1)], m: ["length", ten(3)], km: ["length", ten(6)],
  mm2: ["area", ten(0)], cm2: ["area", ten(2)], m2: ["area", ten(6)],
  mm3: ["volume", ten(0)], cm3: ["volume", ten(3)], m3: ["volume", ten(9)],
  mg: ["mass", ten(-6)], g: ["mass", ten(-3)], kg: ["mass", ten(0)], t: ["mass", ten(3)],
  "kg/m3": ["density", ten(0)], "g/cm3": ["density", ten(3)],
  "°": ["angle", ten(0)], degrees: ["angle", ten(0)],
};

export const unitWords = Object.keys(units);

/** "800 mm", "90°" or "5", as words. */
export function readAmount(words: string[]): Amount | undefined {
  const [number, unit = "", ...rest] = words.length === 1 && /\d°$/.test(words[0]!) ? [words[0]!.slice(0, -1), "°"] : words;
  const value = Fraction.read(number ?? "");
  if (!value || rest.length) return undefined;
  const [kind, size] = unit ? (units[unit] ?? []) : (["count", Fraction.one] as const);
  if (!kind || !size) return undefined;
  const half = new Fraction(1n, 2n * 10n ** BigInt(number!.split(".")[1]?.length ?? 0));
  return { kind, value: value.mul(size), unit, within: half.mul(size) };
}

/** An amount for a reader, in a unit. "about" is said when digits are left off. */
export function say(value: Fraction, unit: string): string {
  const { text, exact } = value.div(units[unit]?.[1] ?? Fraction.one).decimal();
  return `${exact ? "" : "about "}${text}${unit && unit !== "°" ? " " : ""}${unit}`;
}

/** An amount that may be out by so much, with only the digits that are sure. */
export function about(value: Fraction, unit: string, rough: Fraction): string {
  const size = units[unit]?.[1] ?? Fraction.one;
  const last = ten(Math.max(-3, Math.ceil(Math.log10(rough.div(size).toNumber() * 2 || 1e-9))));
  const { n, d } = value.div(size).div(last).add(Fraction.half);
  return `about ${new Fraction(n / d).mul(last).decimal().text}${unit ? " " : ""}${unit}`;
}

export const isA: Record<Kind, string> = {
  length: "a length", area: "an area", volume: "a volume", mass: "a mass", density: "a density", angle: "an angle", count: "a count",
};
/** A length that only has to be roughly right, to one digit: "0.0002 mm". */
export const small = (mm: number): string => `${mm.toFixed(Math.max(0, Math.ceil(-Math.log10(mm))))} mm`;
