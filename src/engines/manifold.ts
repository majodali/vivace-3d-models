// The same questions asked of Manifold, which works with flat faces. It is the second
// opinion on what the tool's own engine says of turned parts, and on what the full engine
// makes, and shares no code with either.

import start, { type Manifold, type Mat4 } from "manifold-3d";
import { at as spotOn, type Piece, seen, turnsLeft } from "../drawn.ts";
import { type Meeting, meetings, without } from "../rounding.ts";
import { axes, type Box, type Form, type Solid, type Step } from "../solids.ts";
import type { At, Second } from "./engine.ts";

const round = 256; // flat faces round a ball

/** `fine`: how many flat faces round a cylinder. With 512 the Shelf bracket is within 0.03 % of round, in a quarter of a second, and with
 *  256 within 0.1 %, in a tenth. In Node it finds its own file. In a page it is given what is in that file. */
export async function manifold(fine = 512, wasm?: Uint8Array): Promise<Second> {
  const engine = await (start as (o?: object) => ReturnType<typeof start>)(wasm ? { wasmBinary: wasm } : undefined);
  engine.setup();
  const M = engine.Manifold;
  const numbers = (b: Box): [[number, number, number], [number, number, number]] =>
    [axes.map((x) => b[x][0].toNumber()), axes.map((x) => b[x][1].sub(b[x][0]).toNumber())] as [[number, number, number], [number, number, number]];
  const box = (b: Box): Manifold => {
    const [at, long] = numbers(b);
    return M.cube(long).translate(at);
  };
  /** What is made of one that is not needed after that. */
  function after(m: Manifold, next: (m: Manifold) => Manifold): Manifold {
    const made = next(m);
    if (made !== m) m.delete();
    return made;
  }
  /** What stands at 0 is laid down along x, y or z, and put in its place. */
  const laid = (up: Manifold, along: number, at: number[]): Manifold =>
    after(after(up, (m) => (along === 2 ? m : m.rotate(along ? [-90, 0, 0] : [0, 90, 0]))), (m) => m.translate(at as [number, number, number]));
  /** Along x, y or z, from the middle of its first end. */
  const cylinder = (along: number, at: number[], r: number, long: number): Manifold => laid(M.cylinder(long, r, r, fine), along, at);
  /** Its points, with flat sides for its arcs, anticlockwise. Those of something spun are cut both ways, so there are fewer. */
  function corners(outline: Piece[], spun: boolean): [number, number][] {
    const all = outline.map(seen).flatMap((p) => { const n = p.arc ? sidesOf(p.arc.turn, spun) : 1; return Array.from({ length: n }, (_, i) => spotOn(p, i / n)); });
    const last = seen(outline.at(-1)!).to;
    if (Math.hypot(last[0] - all[0]![0], last[1] - all[0]![1]) > 0) all.push(last); // it ends on the axis, and not where it starts
    return turnsLeft(outline) ? all : all.reverse();
  }
  const sidesOf = (turn: number, spun: boolean): number => Math.max(1, Math.ceil(((spun ? fine / 4 : fine) * Math.abs(turn)) / (2 * Math.PI)));
  function whole({ kind, box: b, along, outline }: Form): Manifold {
    const [at, long] = numbers(b);
    if (kind === "box") return box(b);
    const middle = at.map((x, i) => x + long[i]! / 2) as typeof at;
    if (outline) {
      const k = axes.indexOf(along!);
      const flat = corners(outline, kind === "spun");
      // drawn on x and y, and then put with those along the two directions that they are for
      if (kind === "pushed") {
        const to = [[0, 1, 0], [0, 0, 1], [1, 0, 0]] as const;
        const from = [0, 1, 2].map((i) => (i === k ? at[k]! : 0)) as typeof at;
        const up = M.extrude([k === 1 ? flat.map(([x, z]): [number, number] => [x, -z]).reverse() : flat], long[k]!);
        return k ? laid(up, k, from) : after(after(up, (m) => m.transform([...to[0]!, 0, ...to[1]!, 0, ...to[2]!, 0, 0, 0, 0, 1] as Mat4)), (m) => m.translate(from));
      }
      return laid(M.revolve([flat], fine / 2), k, middle.map((x, i) => (i === k ? 0 : x)));
    }
    if (kind === "ball") return M.sphere(long[0] / 2, round).translate(middle);
    const i = axes.indexOf(along!);
    middle[i] = at[i]!;
    return cylinder(i, middle, long[(i + 1) % 3]! / 2, long[i]!);
  }
  /** Each edge is looked at with none of the earlier roundings that it meets, and then what is outside its arc goes from what there is. Seen along
   *  the edge there are four corners. Where one is material, what is outside the arc goes. Where three are, the fourth is filled up to it. Where two
   *  or four are, or none, there is no edge, as where a slot goes through it. */
  function rounded(m: Manifold, steps: Step[], now: number): Manifold | undefined {
    const { edges, by } = steps[now] as Extract<Step, { do: "round" }>;
    const r = by.toNumber();
    const all = meetings(steps, now);
    const but = (which: Meeting[]): Manifold | undefined => (which.some((x) => x.before.length) ? made1(without(steps, now, which)) : m);
    const [sharp, base] = [but(all), but(all.filter((x) => !x.round && x.now.length === 1))];
    if (!sharp || !base) return undefined;
    const four = [[1, 1], [1, -1], [-1, 1], [-1, -1]] as const;
    let [some, out] = [false, m];
    for (const { along, box: edge } of edges) {
      const [at, long] = numbers(edge);
      const i = axes.indexOf(along);
      const [u, v] = [(i + 1) % 3, (i + 2) % 3];
      /** From the edge so far into one of the four corners, from one place along it to another. */
      const beside = (su: number, sv: number, far: number, [a, b] = [at[i]!, at[i]! + long[i]!]): Manifold => {
        const [from, size] = [[...at], [...long]] as [typeof at, typeof long];
        [from[i], size[i]] = [a, b - a];
        size[u] = size[v] = far;
        if (su < 0) from[u]! -= far;
        if (sv < 0) from[v]! -= far;
        return M.cube(size).translate(from);
      };
      const near = base.intersect(M.union(four.map(([su, sv]) => beside(su, sv, r / 1000)))); // so that all of it is asked for once
      const tips = four.map(([su, sv]) => near.intersect(beside(su, sv, r / 1000)).decompose().map((x) => x.boundingBox()).map((x) => [x.min[i]!, x.max[i]!] as const));
      const stops = [...new Set([at[i]!, at[i]! + long[i]!, ...tips.flat(2)])].sort((a, b) => a - b);
      let any = false;
      for (const [k, to] of stops.slice(1).entries()) {
        const from = stops[k]!;
        if (to - from < long[i]! * 1e-9) continue;
        const full = four.filter((_, q) => tips[q]!.some(([a, b]) => a < (from + to) / 2 && b > (from + to) / 2));
        const corner = full.length === 1 ? full[0]! : full.length === 3 ? four.find((q) => !full.includes(q))! : undefined;
        if (!corner) continue;
        const middle = [...at];
        [middle[i], middle[u], middle[v]] = [from, at[u]! + corner[0] * r, at[v]! + corner[1] * r];
        const past = beside(corner[0], corner[1], r, [from, to]).subtract(cylinder(i, middle, r, to - from));
        [any, out] = [true, full.length === 1 ? out.subtract(past) : out.add(past)];
      }
      if (!any) return undefined;
      some = true;
    }
    for (const x of all) {
      if (x.now.length < 2) continue;
      const at = x.at.map((f) => f.toNumber()) as [number, number, number];
      const cube = (far: number, into: number[]) => M.cube([far, far, far]).translate(at.map((a, i) => (into[i]! > 0 ? a : a - far)) as [number, number, number]);
      const full = [...Array(8).keys()].filter((k) => { const c = cube(r / 1000, [k & 1 ? 1 : -1, k & 2 ? 1 : -1, k & 4 ? 1 : -1]); return sharp.intersect(c).volume() > c.volume() / 2; }).length;
      let past: Manifold | undefined;
      if (x.now.length === 3) past = cube(r, x.into).subtract(M.sphere(r, round).translate(at.map((a, i) => a + r * x.into[i]!) as typeof at));
      else if (x.round) past = ring(axes.indexOf(x.round), at, x.into, x.before[0]!.by.toNumber(), r, full === 1 || full === 7);
      if (past) out = full < 4 ? out.subtract(past) : out.add(past);
    }
    return some ? out : undefined;
  }
  /** What is between an arc that goes round a corner and the two sides that it goes along: spun round the middle of that corner, and a quarter of it. */
  function ring(w: number, at: [number, number, number], into: number[], corner: number, r: number, within: boolean): Manifold {
    const way = within ? -1 : 1; // from the corner's own arc, where the middle of the other arc is
    const arc = Array.from({ length: fine / 4 + 1 }, (_, k) => (k * 2 * Math.PI) / fine).map((a): [number, number] => [corner + way * r * (1 - Math.cos(a)), r * (1 - Math.sin(a))]);
    const profile = [[corner, 0], ...arc.map(([x, y]) => [x, y])] as [number, number][]; // first out from the side, and up
    let spun = M.revolve([way > 0 ? profile.reverse() : profile], fine);
    if (spun.volume() < 0 || spun.isEmpty()) spun = M.revolve([[...profile].reverse()], fine);
    // up is the direction that the side faces along
    if (into[w]! < 0) spun = spun.mirror([0, 0, 1]);
    const lying = w === 2 ? spun : w === 0 ? spun.rotate([0, 90, 0]) : spun.rotate([-90, 0, 0]);
    const middle = at.map((a, i) => (i === w ? a : a + corner * into[i]!)) as typeof at;
    const far = corner + r;
    const quarter = M.cube([0, 1, 2].map((i) => (i === w ? 2 * r : far)) as typeof at).translate(middle.map((a, i) => (i === w ? a - r : into[i]! > 0 ? a - far : a)) as typeof at);
    return lying.translate(middle).intersect(quarter);
  }
  /** The last ones that were made, up to so many faces: its memory is not cleared by itself. */
  const made = new Map<Solid, Manifold | "not">();
  const most = 2_000_000;
  const faces = (m: Manifold | "not"): number => (m === "not" ? 0 : m.numTri());
  function made1(s: Solid): Manifold | undefined {
    let m = made.get(s);
    if (!m) {
      m = s.steps.reduce<Manifold | undefined>((m, step, i) => {
        if (step.do === "start") return whole(step.form);
        if (!m) return undefined;
        if (step.do === "round") return rounded(m, s.steps, i);
        const tool = whole(step.form);
        const next = step.do === "add" ? m.add(tool) : step.do === "cut" ? m.subtract(tool) : m.intersect(tool);
        for (const x of [m, tool]) x.delete();
        return next;
      }, undefined) ?? "not";
      made.set(s, m);
      // never the last two, which are being looked at
      for (let all = [...made.values()].reduce((n, x) => n + faces(x), 0); all > most && made.size > 2;) {
        const [old, gone] = made.entries().next().value!;
        all -= faces(gone);
        made.delete(old);
        if (gone !== "not") gone.delete();
      }
    }
    return m === "not" ? undefined : m;
  }
  function make(s: Solid): Manifold {
    const m = made1(s);
    if (!m) throw new Error("Manifold cannot make this.");
    return m;
  }
  function ask(a: At, b: At, question: (a: Manifold, b: Manifold) => number): number {
    const [p, q] = [a, b].map(({ solid, turn }) => {
      const m = make(solid);
      if (!turn) return { m, own: false };
      const n = turn.m.map((row) => row.map((x) => x.toNumber()));
      return { m: m.transform([...[0, 1, 2].flatMap((c) => [n[0]![c]!, n[1]![c]!, n[2]![c]!, 0]), ...turn.t.map((x) => x.toNumber()), 1] as Mat4), own: true };
    }) as [{ m: Manifold; own: boolean }, { m: Manifold; own: boolean }];
    const answer = question(p.m, q.m);
    for (const x of [p, q]) if (x.own) x.m.delete();
    return answer;
  }
  const long = (a: At, b: At) => Math.max(...[a, b].flatMap((x) => numbers(x.solid.box).flat().map(Math.abs)));
  return {
    name: "Manifold",
    error: (s) => (s.ball ? numbers(s.box)[1][0] * 0.5 * (1 - Math.cos(Math.PI / round) ** 2) : 0),
    // it tells how much is shared, and not how deep. What rounding leaves is a skin thinner than a billionth of the size
    into: (a, b) => ask(a, b, (p, q) => {
      const both = p.intersect(q);
      const [volume, area] = [both.volume(), both.surfaceArea()];
      both.delete();
      return volume > 0 && volume > area * 1e-9 * long(a, b) ? Infinity : 0;
    }),
    between: (a, b) => ask(a, b, (p, q) => p.minGap(q, long(a, b) * 4)),
    // Its cylinders are smaller than round ones, by the slices between the faces and the arc, and that is as far as it can be out,
    // over the length that the part has in that direction. A surface can be out by more, where a flat side only just goes into a round one.
    measure(s) {
      const m = made1(s);
      if (!m) return undefined;
      const all = m.boundingBox();
      const size = [0, 1, 2].map((i) => all.max[i]! - all.min[i]!);
      const error = { volume: 1e-9 * size.reduce((a, b) => a * b, 1), surface: 1e-9 * size[0]! * size[1]! };
      const off = (r: number, n: number, long: number) => {
        const slices = r * r * (Math.PI - (n / 2) * Math.sin((2 * Math.PI) / n));
        error.volume += slices * long;
        error.surface += slices * 2 + 5 * 2 * r * (Math.PI - n * Math.sin(Math.PI / n)) * long;
      };
      for (const [k, step] of s.steps.entries()) {
        if (step.do === "round") {
          const r = step.by.toNumber();
          for (const e of step.edges) off(r, fine, size[axes.indexOf(e.along)]!);
          for (const x of meetings(s.steps, k)) {
            const corner = x.round && x.before[0]!.by.toNumber();
            if (corner) (off(r, fine, 2 * (corner + r)), off(corner + r, fine, r));
            else if (x.now.length > 2) off(r, round, 2 * r); // an eighth of a ball
          }
        } else if (step.form.outline) {
          const { kind, outline, box } = step.form;
          const long = numbers(box)[1][axes.indexOf(step.form.along!)]!;
          const wide = kind === "spun" ? Math.max(...numbers(box)[1]) : 0;
          // each arc is cut into flat pieces, and if it is spun, so is the round that it goes
          for (const { arc } of outline.map(seen)) if (arc) off(arc.r, (sidesOf(arc.turn, kind === "spun") * 2 * Math.PI) / Math.abs(arc.turn), kind === "spun" ? Math.PI * wide : long);
          if (kind === "spun") {
            off(wide / 2, fine / 2, long);
            error.surface += 10 * (Math.PI / (fine / 2)) ** 2 * m.surfaceArea();
          }
        } else if (step.form.kind !== "box") {
          const i = axes.indexOf(step.form.along ?? "x");
          const across = numbers(step.form.box)[1][(i + 1) % 3]!;
          if (step.form.kind === "ball") off(across / 2, round, 7.5 * across); // its faces are not all of one size
          else off(across / 2, fine, size[i]!);
        }
      }
      return { volume: m.volume(), surface: m.surfaceArea(), error };
    },
  };
}
