/*
 * Small pixel-art glyphs for buttons, drawn on a grid of whole "art pixels"
 * (2 CSS px each, the same cell as the figure's dither) with crisp edges.
 */

const pixels = (cells: [number, number][]) => cells.map(([x, y]) => `M${x} ${y}h1v1h-1z`).join("");

// Pip positions on a 9×9 die, for each face.
const PIPS: Record<number, [number, number][]> = {
  1: [[4, 4]],
  2: [
    [2, 2],
    [6, 6],
  ],
  3: [
    [2, 2],
    [4, 4],
    [6, 6],
  ],
  4: [
    [2, 2],
    [6, 2],
    [2, 6],
    [6, 6],
  ],
  5: [
    [2, 2],
    [6, 2],
    [4, 4],
    [2, 6],
    [6, 6],
  ],
  6: [
    [2, 2],
    [6, 2],
    [2, 4],
    [6, 4],
    [2, 6],
    [6, 6],
  ],
};

// The die's edge: a square with its corner pixels knocked out.
const DIE_EDGE = "M1 0h7v1H1zM1 8h7v1H1zM0 1h1v7H0zM8 1h1v7H8z";

/** A die showing `face` (1–6), for "roll a new one". */
export function DieIcon({ face }: { face: number }) {
  return (
    <svg viewBox="0 0 9 9" width="18" height="18" aria-hidden="true" className="pixel-icon">
      <path d={DIE_EDGE} fill="currentColor" />
      <path d={pixels(PIPS[face] ?? PIPS[5])} fill="currentColor" />
    </svg>
  );
}

/** A left-pointing arrow, for links back. */
export function BackIcon() {
  return (
    <svg viewBox="0 0 9 7" width="18" height="14" aria-hidden="true" className="pixel-icon">
      <path
        d={`${pixels([
          [3, 0],
          [2, 1],
          [1, 2],
          [1, 4],
          [2, 5],
          [3, 6],
        ])}M0 3h9v1H0z`}
        fill="currentColor"
      />
    </svg>
  );
}
