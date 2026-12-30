import { box, type Solid } from "./kernel.ts";

export interface Board { name: string; size: [number, number, number]; solid: Solid }

export function bookshelf({ width = 800, height = 1800, depth = 280, board = 18, plinth = 60, shelves = 5 } = {}) {
  const gap = (height - plinth - shelves * board) / (shelves - 1);
  const piece = (name: string, at: [number, number, number], size: [number, number, number]): Board =>
    ({ name, size, solid: box(at, size) });
  const parts = [
    piece("left side", [0, 0, 0], [board, depth, height]),
    piece("right side", [width - board, 0, 0], [board, depth, height]),
    ...Array.from({ length: shelves }, (_, i) =>
      piece(`shelf ${i + 1}`, [board, 0, plinth + i * (board + gap)], [width - 2 * board, depth, board])),
    piece("back panel", [0, depth, 0], [width, 6, height]),
  ];
  return { gap, parts };
}
