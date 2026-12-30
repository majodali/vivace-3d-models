// Makes examples/bar-magnet-field.csv: the field of two magnetic poles, followed from
// one to the other. A stand-in for what a physics simulation would hand back.
//
//   node by-hand/field-lines.ts > examples/bar-magnet-field.csv

const pole = 27; // mm above and below the magnet's middle
const strengthAtOneMillimetre = 9000; // mT, of one pole, falling with the square of the distance

const field = (x: number, z: number): [number, number] => {
  const near = Math.hypot(x, z - pole) ** 3;
  const far = Math.hypot(x, z + pole) ** 3;
  const k = strengthAtOneMillimetre;
  return [k * (x / near - x / far), k * ((z - pole) / near - (z + pole) / far)];
};

console.log("line,right,back,up,strength");
[40, 70, 100, 130].flatMap((a) => [a, -a]).forEach((launch, i) => {
  const a = (launch * Math.PI) / 180;
  let x = Math.sin(a);
  let z = pole + Math.cos(a);
  let since = Infinity;
  const say = () => {
    const [bx, bz] = field(x, z);
    console.log([i + 1, x.toFixed(3), "0", z.toFixed(3), Math.hypot(bx, bz).toFixed(3)].join(","));
  };
  const step = 0.02;
  while (Math.hypot(x, z + pole) > 1) {
    if (since >= 4) (say(), (since = 0));
    // midpoint rule along the direction of the field
    const unit = ([bx, bz]: [number, number]) => [bx / Math.hypot(bx, bz), bz / Math.hypot(bx, bz)] as const;
    const [ux, uz] = unit(field(x, z));
    const [mx, mz] = unit(field(x + (ux * step) / 2, z + (uz * step) / 2));
    x += mx * step;
    z += mz * step;
    since += step;
  }
  say();
});
