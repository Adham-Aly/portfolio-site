/**
 * A small, hand-shaped 2-D "loss surface" and an Adam optimiser that descends
 * it. Used by the home page hero (contours drawn on the server, the
 * optimiser's path on the client) and by the Open Graph card.
 *
 * Everything here is deterministic and dependency-free so the server and the
 * browser compute byte-identical paths.
 */

// Parameter space shown in the plot (θ₁ across, θ₂ up): a wide 2:1 plate.
export const DOMAIN = { x0: -2, x1: 2, y0: -1, y1: 1 } as const;

// Size of the SVG coordinate system the plot is drawn in.
export const VIEW = { width: 600, height: 300 } as const;

type Well = { x: number; y: number; s: number; depth: number };

// Negative depth is a hill. One global minimum, three shallower local ones,
// and a ridge between them, so different starting points end in different
// places.
const WELLS: Well[] = [
  { x: 0.95, y: -0.22, s: 0.4, depth: 1.05 },
  { x: -1.1, y: 0.3, s: 0.32, depth: 0.62 },
  { x: -0.3, y: -0.5, s: 0.24, depth: 0.42 },
  { x: 1.6, y: 0.55, s: 0.2, depth: 0.28 },
  { x: 0.1, y: 0.35, s: 0.32, depth: -0.4 },
];

// A tilted quadratic bowl, so the edges rise, plus a faint ripple.
const BOWL = { xx: 0.11, yy: 0.3, xy: 0.06 };
const RIPPLE = { a: 0.035, fx: 2.6, px: 1, fy: 3 };

function surface(x: number, y: number): number {
  let value = BOWL.xx * x * x + BOWL.yy * y * y + BOWL.xy * x * y;
  value += RIPPLE.a * Math.sin(RIPPLE.fx * x + RIPPLE.px) * Math.cos(RIPPLE.fy * y);
  for (const w of WELLS) {
    const dx = x - w.x;
    const dy = y - w.y;
    value -= w.depth * Math.exp(-(dx * dx + dy * dy) / (2 * w.s * w.s));
  }
  return value;
}

// The surface's lowest value, found once by a fine grid search, so that loss
// reads 0 at the global minimum the way a well-fit model's would.
const FLOOR = (() => {
  let min = Infinity;
  for (let i = 0; i <= 400; i++) {
    for (let j = 0; j <= 200; j++) {
      const x = DOMAIN.x0 + (i / 400) * (DOMAIN.x1 - DOMAIN.x0);
      const y = DOMAIN.y0 + (j / 200) * (DOMAIN.y1 - DOMAIN.y0);
      min = Math.min(min, surface(x, y));
    }
  }
  return min;
})();

export function loss(x: number, y: number): number {
  return surface(x, y) - FLOOR;
}

export function gradient(x: number, y: number): [number, number] {
  let gx = 2 * BOWL.xx * x + BOWL.xy * y;
  let gy = 2 * BOWL.yy * y + BOWL.xy * x;
  gx += RIPPLE.a * RIPPLE.fx * Math.cos(RIPPLE.fx * x + RIPPLE.px) * Math.cos(RIPPLE.fy * y);
  gy -= RIPPLE.a * RIPPLE.fy * Math.sin(RIPPLE.fx * x + RIPPLE.px) * Math.sin(RIPPLE.fy * y);
  for (const w of WELLS) {
    const dx = x - w.x;
    const dy = y - w.y;
    const s2 = w.s * w.s;
    const g = w.depth * Math.exp(-(dx * dx + dy * dy) / (2 * s2));
    gx += (g * dx) / s2;
    gy += (g * dy) / s2;
  }
  return [gx, gy];
}

export const toView = (x: number, y: number): [number, number] => [
  ((x - DOMAIN.x0) / (DOMAIN.x1 - DOMAIN.x0)) * VIEW.width,
  ((DOMAIN.y1 - y) / (DOMAIN.y1 - DOMAIN.y0)) * VIEW.height,
];

export const fromView = (vx: number, vy: number): [number, number] => [
  DOMAIN.x0 + (vx / VIEW.width) * (DOMAIN.x1 - DOMAIN.x0),
  DOMAIN.y1 - (vy / VIEW.height) * (DOMAIN.y1 - DOMAIN.y0),
];

export type Run = {
  // SVG path through every step, in VIEW coordinates.
  d: string;
  steps: number;
  start: [number, number];
  end: [number, number];
  startLoss: number;
  endLoss: number;
};

/** Runs Adam from (x, y) until it settles, recording every step. */
export function descend(
  x: number,
  y: number,
  { lr = 0.035, beta1 = 0.9, beta2 = 0.999, eps = 1e-8, maxSteps = 600 } = {},
): Run {
  const startLoss = loss(x, y);
  let mx = 0;
  let my = 0;
  let vx = 0;
  let vy = 0;
  const round = ([a, b]: [number, number]): [number, number] => [
    Math.round(a * 10) / 10,
    Math.round(b * 10) / 10,
  ];
  const start = round(toView(x, y));
  let [px, py] = start;
  let d = `M${px.toFixed(1)} ${py.toFixed(1)}`;
  let steps = 0;
  let still = 0;

  for (let t = 1; t <= maxSteps; t++) {
    const [gx, gy] = gradient(x, y);
    mx = beta1 * mx + (1 - beta1) * gx;
    my = beta1 * my + (1 - beta1) * gy;
    vx = beta2 * vx + (1 - beta2) * gx * gx;
    vy = beta2 * vy + (1 - beta2) * gy * gy;
    const mhx = mx / (1 - beta1 ** t);
    const mhy = my / (1 - beta1 ** t);
    const vhx = vx / (1 - beta2 ** t);
    const vhy = vy / (1 - beta2 ** t);
    const sx = (lr * mhx) / (Math.sqrt(vhx) + eps);
    const sy = (lr * mhy) / (Math.sqrt(vhy) + eps);
    x = Math.min(DOMAIN.x1, Math.max(DOMAIN.x0, x - sx));
    y = Math.min(DOMAIN.y1, Math.max(DOMAIN.y0, y - sy));
    steps = t;

    const [nx, ny] = toView(x, y);
    // Skip sub-pixel moves in the drawn path; the optimiser still takes them.
    if (Math.hypot(nx - px, ny - py) >= 0.6) {
      d += `L${nx.toFixed(1)} ${ny.toFixed(1)}`;
      px = nx;
      py = ny;
    }

    // Settled: the update has been negligible for a while.
    still = Math.hypot(sx, sy) < 4e-4 ? still + 1 : 0;
    if (still >= 12) break;
  }

  // Always finish the drawn path exactly where the optimiser stopped.
  const end = round(toView(x, y));
  if (end[0] !== Math.round(px * 10) / 10 || end[1] !== Math.round(py * 10) / 10) {
    d += `L${end[0].toFixed(1)} ${end[1].toFixed(1)}`;
  }

  return {
    d,
    steps,
    start,
    end,
    startLoss,
    endLoss: loss(x, y),
  };
}

/** Where the first run starts: high in one corner, so it is pulled past the
 * small well there before it settles in the global minimum. */
export const DEFAULT_START: [number, number] = [1.55, 0.9];
