// Linear equations, solved exactly. Their order makes no difference to the answer (R4).
// Each value keeps which equations it came from, so that a tool can say what settled it
// and which ones cannot all be so.

import { Fraction } from "./fraction.ts";

/** The sum of some unknowns, each so many times, and a number. */
export class Sum {
  readonly of: Map<string, Fraction>;
  readonly and: Fraction;

  constructor(of: Iterable<[string, Fraction]> = [], and: Fraction = Fraction.zero) {
    this.of = new Map([...of].filter(([, k]) => !k.isZero()));
    this.and = and;
  }

  static unknown = (name: string): Sum => new Sum([[name, Fraction.one]]);
  static number = (value: Fraction): Sum => new Sum([], value);

  plus(o: Sum, times: Fraction = Fraction.one): Sum {
    const of = new Map(this.of);
    for (const [name, k] of o.of) of.set(name, (of.get(name) ?? Fraction.zero).add(k.mul(times)));
    return new Sum(of, this.and.add(o.and.mul(times)));
  }
  minus(o: Sum): Sum { return this.plus(o, Fraction.one.neg()); }
  times(k: Fraction): Sum { return new Sum().plus(this, k); }
}

interface Row { sum: Sum; from: Sum } // `from` counts equations: how much of each went in

export interface Conflict { equations: number[]; by: Fraction }

export class Solver {
  /** Each settled unknown, as a sum of those that are not settled. */
  private rows = new Map<string, Row>();
  readonly conflicts: Conflict[] = [];

  /** Takes in that a sum is nothing. */
  add(sum: Sum, equation: number): void {
    const { sum: left, from } = this.reduce({ sum, from: Sum.unknown(String(equation)) });
    const [first] = left.of;
    if (!first) {
      if (!left.and.isZero()) this.conflicts.push({ equations: numbers(from), by: left.and.abs() });
      return; // otherwise it was already so
    }
    const [name, k] = first;
    const rest = { sum: left.times(Fraction.one.div(k).neg()).plus(Sum.unknown(name)), from: from.times(Fraction.one.div(k).neg()) };
    for (const [other, row] of this.rows) {
      const times = row.sum.of.get(name);
      if (times) this.rows.set(other, replaced(row, name, rest, times));
    }
    this.rows.set(name, rest);
  }

  private reduce(row: Row): Row {
    for (const name of [...row.sum.of.keys()]) {
      const known = this.rows.get(name);
      const times = row.sum.of.get(name);
      if (known && times) row = replaced(row, name, known, times);
    }
    return row;
  }

  /** What a sum comes to: a number, if no unknowns are left in it. */
  value(sum: Sum): { sum: Sum; equations: number[] } {
    const { sum: left, from } = this.reduce({ sum, from: new Sum() });
    return { sum: left, equations: numbers(from) };
  }
}

const replaced = (row: Row, name: string, by: Row, times: Fraction): Row => ({
  sum: row.sum.minus(new Sum([[name, times]])).plus(by.sum, times),
  from: row.from.plus(by.from, times),
});
const numbers = (from: Sum): number[] => [...from.of.keys()].map(Number).sort((a, b) => a - b);
