import { box } from "./kernel.ts";

// The sitter looks to the front, -y, so the sitter's left is +x.
export const armchair = {
  "left arm": box([630, 0, 0], [120, 750, 620]),
  "right arm": box([0, 0, 0], [120, 750, 620]),
  backrest: box([120, 600, 0], [510, 150, 900]),
  seat: box([120, 0, 120], [510, 600, 300]),
  "book pocket": box([750, 245, 360], [30, 260, 200]),
};
