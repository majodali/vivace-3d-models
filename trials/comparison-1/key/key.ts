// The right answers, by arithmetic. key.test.ts builds the same things from the .3d files
// beside this one, which were written from the descriptions and not from here.

/** From the left, front and bottom as you face it, then how wide, deep and high. */
export type Box = [number, number, number, number, number, number];
type Sizes = Record<string, number>;

const up = (n: number): number[] => Array.from({ length: n }, (_, i) => i + 1);

export const right: Record<string, { given: Sizes; changed: Sizes[]; parts: (s: any) => Record<string, Box> }> = {
  table: {
    given: { length: 1600, depth: 800, height: 740 },
    changed: [{ height: 900 }, { length: 1200, depth: 600, height: 450 }],
    parts: ({ length: l, depth: d, height: h }) => {
      const leg = h - 30;
      return {
        "table top": [0, 0, leg, l, d, 30],
        "front left leg": [40, 40, 0, 70, 70, leg], "front right leg": [l - 110, 40, 0, 70, 70, leg],
        "back left leg": [40, d - 110, 0, 70, 70, leg], "back right leg": [l - 110, d - 110, 0, 70, 70, leg],
        "front rail": [110, 50, leg - 100, l - 220, 20, 100], "back rail": [110, d - 70, leg - 100, l - 220, 20, 100],
        "left rail": [50, 110, leg - 100, 20, d - 220, 100], "right rail": [l - 70, 110, leg - 100, 20, d - 220, 100],
      };
    },
  },
  chest: {
    given: { width: 900, depth: 450, height: 1000, drawers: 4 },
    changed: [{ drawers: 6 }, { width: 700, depth: 500, height: 1210, drawers: 3 }],
    parts: ({ width: w, depth: d, height: h, drawers: n }) => {
      const front = (h - 4 - 70 - 4 * (n - 1)) / n;
      return {
        "left side": [0, 18, 0, 18, d - 18, h], "right side": [w - 18, 18, 0, 18, d - 18, h],
        "top board": [18, 18, h - 18, w - 36, d - 18, 18], "bottom board": [18, 18, 70, w - 36, d - 18, 18],
        "back panel": [18, d - 8, 88, w - 36, 8, h - 18 - 88],
        ...Object.fromEntries(up(n).map((k) => [`drawer front ${k}`, [2, 0, 70 + (k - 1) * (front + 4), w - 4, 18, front]])),
      };
    },
  },
  steps: {
    given: { climb: 1400, going: 260, treads: 7 },
    changed: [{ climb: 1530, treads: 8 }, { climb: 1000, going: 300, treads: 5 }],
    parts: ({ climb: c, going: g, treads: n }) => {
      const rise = c / (n + 1);
      return {
        floor: [0, 0, 0, 1000, 4000, 150], landing: [0, 2800, c, 1000, 1200, 150],
        ...Object.fromEntries(up(n).map((k) => [`tread ${k}`, [0, 2500 - (n - k) * g, 150 + k * rise - 40, 1000, 300, 40]])),
      };
    },
  },
  sofa: {
    given: { width: 2600, "footrest depth": 700 },
    changed: [{ width: 2200 }, { width: 3000, "footrest depth": 550 }],
    // The left of whoever sits on it is the right of whoever faces it. The side table is at 0.
    parts: ({ width: w, "footrest depth": f }) => ({
      "side table": [0, f + 950 - 350, 0, 400, 350, 500],
      "right arm": [400, f, 0, 250, 950, 620], "left arm": [400 + w - 200, f, 0, 200, 950, 620],
      backrest: [650, f + 730, 0, w - 450, 220, 850], seat: [650, f, 0, w - 450, 730, 430],
      footrest: [400 + w - 900, 0, 0, 900, f, 430],
    }),
  },
};

/** What the notes have to say of the two that cannot be built as described. */
export const notes = {
  bookcase: ["The heights do not add up: 80 + 5 x 22 + 4 x 400 is 1790, and not 1800."],
  "tv-stand": ["Nothing says where the divider is, left to right.", "Nothing says where the shelf is, front to back: it is 360 deep, and the sides are 400."],
};
