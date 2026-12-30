// Exact numbers. Positions and sizes are worked out in these, so nothing is lost to
// rounding until a number is written for a reader.

const gcd = (a: bigint, b: bigint): bigint => {
  while (b) [a, b] = [b, a % b];
  return a < 0n ? -a : a;
};

/** The whole part of a square root, by Newton's way. */
function root(n: bigint): bigint {
  if (n < 2n) return n;
  let x = 1n << BigInt((n.toString(2).length + 1) >> 1);
  for (;;) {
    const next = (x + n / x) >> 1n;
    if (next >= x) return x;
    x = next;
  }
}

export class Fraction {
  readonly n: bigint;
  readonly d: bigint;

  constructor(n: bigint, d: bigint = 1n) {
    if (d === 0n) throw new RangeError("division by zero");
    const g = (gcd(n, d) || 1n) * (d < 0n ? -1n : 1n);
    this.n = n / g;
    this.d = d / g;
  }

  static readonly zero = new Fraction(0n);
  static readonly one = new Fraction(1n);
  static readonly half = new Fraction(1n, 2n);
  /** To 35 places: the one number here that is not exact. */
  static readonly pi = new Fraction(314159265358979323846264338327950288n, 10n ** 35n);

  /** From a number as it is written: "412.5" is 825/2. */
  static read(written: string): Fraction | undefined {
    const m = /^(-?)(\d+)(?:\.(\d+))?$/.exec(written);
    if (!m) return undefined;
    const decimals = m[3] ?? "";
    const n = new Fraction(BigInt(m[2]! + decimals), 10n ** BigInt(decimals.length));
    return m[1] ? n.neg() : n;
  }

  static of = (whole: number): Fraction => new Fraction(BigInt(whole));

  add(o: Fraction): Fraction { return new Fraction(this.n * o.d + o.n * this.d, this.d * o.d); }
  sub(o: Fraction): Fraction { return new Fraction(this.n * o.d - o.n * this.d, this.d * o.d); }
  mul(o: Fraction): Fraction { return new Fraction(this.n * o.n, this.d * o.d); }
  div(o: Fraction): Fraction { return new Fraction(this.n * o.d, this.d * o.n); }
  neg(): Fraction { return new Fraction(-this.n, this.d); }
  abs(): Fraction { return this.n < 0n ? this.neg() : this; }
  sign(): -1 | 0 | 1 { return this.n < 0n ? -1 : this.n > 0n ? 1 : 0; }
  compare(o: Fraction): -1 | 0 | 1 { return this.sub(o).sign(); }
  /** The square root: exact where it is a fraction, and to 12 places where it is not. */
  root(): Fraction {
    const whole = root(this.n * this.d);
    if (whole * whole === this.n * this.d) return new Fraction(whole, this.d);
    return new Fraction(root(this.n * this.d * 10n ** 24n), this.d * 10n ** 12n);
  }
  isZero(): boolean { return this.n === 0n; }
  isWhole(): boolean { return this.d === 1n; }

  /** For drawing only. */
  toNumber(): number {
    const whole = this.n / this.d;
    return Number(whole) + Number(this.n - whole * this.d) / Number(this.d);
  }

  /** As a decimal, and whether that is all of it: 1/3 is "0.333", and not all. */
  decimal(most = 3): { text: string; exact: boolean } {
    const scale = 10n ** BigInt(most);
    const twice = this.abs().n * scale * 2n;
    const rounded = (twice + this.d) / (2n * this.d);
    const digits = rounded.toString().padStart(most + 1, "0");
    const text = (digits.slice(0, digits.length - most) + "." + digits.slice(digits.length - most)).replace(/\.?0+$/, "");
    const exact = rounded * this.d * 2n === twice;
    return { text: this.sign() < 0 && rounded !== 0n ? "-" + text : text, exact };
  }
}
