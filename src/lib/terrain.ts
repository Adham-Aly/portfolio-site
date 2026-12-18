/**
 * Random two-parameter "loss surfaces" and the two optimisers that descend
 * them on the home page: Adam and plain stochastic gradient descent (here
 * without the noise, so just gradient descent with a fixed step).
 *
 * A surface is a tilted quadratic bowl (so the rim is high), a handful of
 * Gaussian wells of different depths (one clearly deepest), a bump or two,
 * and a faint ripple. Everything is derived from one integer seed, so the
 * same seed always gives the same surface, and nothing here touches the DOM.
 */

/** Parameter space: θ₁ and θ₂ each run from -1 to 1. */
export const EXTENT = 1;

type Bump = { x: number; y: number; s2: number; depth: number };

/** Any loss over the plotted square, normalised to be drawn. */
export type Surface = {
  /** Normalised loss: 0 at the global minimum, 1 at the highest point. */
  loss: (x: number, y: number) => number;
  /** Gradient of the normalised loss. */
  gradient: (x: number, y: number) => [number, number];
};

export type Terrain = Surface & { seed: number };

// mulberry32: a tiny, good-enough PRNG with a 32-bit state.
function random(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createTerrain(seed: number): Terrain {
  const rand = random(seed);
  const between = (lo: number, hi: number) => lo + rand() * (hi - lo);

  // Bowl: a quadratic form with random stretch and orientation.
  const angle = between(0, Math.PI);
  const ca = Math.cos(angle);
  const sa = Math.sin(angle);
  const stretchU = between(0.45, 0.85);
  const stretchV = between(0.25, 0.55);
  // q(x, y) = xx·x² + yy·y² + xy·x·y
  const xx = stretchU * ca * ca + stretchV * sa * sa;
  const yy = stretchU * sa * sa + stretchV * ca * ca;
  const xy = 2 * (stretchU - stretchV) * ca * sa;

  // Wells, placed by rejection so they don't sit on top of one another.
  const bumps: Bump[] = [];
  const place = (count: number, spread: number, make: (i: number) => Omit<Bump, "x" | "y">) => {
    for (let i = 0, tries = 0; i < count && tries < 200; tries++) {
      const x = between(-spread, spread);
      const y = between(-spread, spread);
      if (bumps.some((b) => Math.hypot(b.x - x, b.y - y) < 0.42)) continue;
      bumps.push({ x, y, ...make(i) });
      i++;
    }
  };
  // The deepest well first, kept away from the rim.
  place(1, 0.5, () => ({ s2: between(0.2, 0.3) ** 2, depth: between(0.95, 1.15) }));
  place(Math.round(between(3, 5)), 0.78, () => ({
    s2: between(0.12, 0.24) ** 2,
    depth: between(0.3, 0.62),
  }));
  // Bumps are wells with negative depth.
  place(Math.round(between(1, 2)), 0.7, () => ({
    s2: between(0.14, 0.26) ** 2,
    depth: -between(0.22, 0.4),
  }));

  const ripple = {
    a: between(0.02, 0.035),
    fx: between(3.5, 6),
    fy: between(3.5, 6),
    px: between(0, Math.PI * 2),
    py: between(0, Math.PI * 2),
  };

  function raw(x: number, y: number): number {
    let value = xx * x * x + yy * y * y + xy * x * y;
    value += ripple.a * Math.sin(ripple.fx * x + ripple.px) * Math.sin(ripple.fy * y + ripple.py);
    for (const b of bumps) {
      const dx = x - b.x;
      const dy = y - b.y;
      value -= b.depth * Math.exp(-(dx * dx + dy * dy) / (2 * b.s2));
    }
    return value;
  }

  function rawGradient(x: number, y: number): [number, number] {
    let gx = 2 * xx * x + xy * y;
    let gy = 2 * yy * y + xy * x;
    const sx = Math.sin(ripple.fx * x + ripple.px);
    const sy = Math.sin(ripple.fy * y + ripple.py);
    gx += ripple.a * ripple.fx * Math.cos(ripple.fx * x + ripple.px) * sy;
    gy += ripple.a * ripple.fy * sx * Math.cos(ripple.fy * y + ripple.py);
    for (const b of bumps) {
      const dx = x - b.x;
      const dy = y - b.y;
      const g = (b.depth * Math.exp(-(dx * dx + dy * dy) / (2 * b.s2))) / b.s2;
      gx += g * dx;
      gy += g * dy;
    }
    return [gx, gy];
  }

  return { seed, ...normalise(raw, rawGradient) };
}

/** A loss and its gradient, rescaled to run from 0 to 1 over the plotted square. */
export function normalise(
  raw: (x: number, y: number) => number,
  rawGradient: (x: number, y: number) => readonly [number, number],
): Surface {
  // A grid search finds the range, then a few gradient steps polish the
  // minimum, so loss really reads 0 there.
  const N = 160;
  let min = Infinity;
  let max = -Infinity;
  let minX = 0;
  let minY = 0;
  for (let i = 0; i <= N; i++) {
    for (let j = 0; j <= N; j++) {
      const x = -EXTENT + (2 * EXTENT * i) / N;
      const y = -EXTENT + (2 * EXTENT * j) / N;
      const value = raw(x, y);
      if (value < min) {
        min = value;
        minX = x;
        minY = y;
      }
      if (value > max) max = value;
    }
  }
  for (let k = 0; k < 200; k++) {
    const [gx, gy] = rawGradient(minX, minY);
    const nx = clamp(minX - 0.002 * gx);
    const ny = clamp(minY - 0.002 * gy);
    const value = raw(nx, ny);
    if (value >= min) break;
    min = value;
    minX = nx;
    minY = ny;
  }
  const range = max - min;

  return {
    loss: (x, y) => (raw(x, y) - min) / range,
    gradient: (x, y) => {
      const [gx, gy] = rawGradient(x, y);
      return [gx / range, gy / range];
    },
  };
}

const clamp = (value: number) => Math.min(EXTENT, Math.max(-EXTENT, value));

export type Optimizer = "adam" | "sgd";

export type Run = {
  optimizer: Optimizer;
  /** x, y, loss for the start and then every step, flattened. */
  points: Float32Array;
  steps: number;
  startLoss: number;
  endLoss: number;
};

export const MAX_STEPS = 1000;

// Learning rates picked so both behave like their textbook selves on these
// surfaces: Adam moves at a near-constant pace and coasts through small
// dips on momentum; SGD's steps shrink with the slope, so it crawls across
// plateaus and stops in whichever basin it reaches first.
const ADAM = { lr: 0.03, beta1: 0.9, beta2: 0.999, eps: 1e-8 };
const SGD = { lr: 0.004 };

/** Runs one optimiser from (x, y) until it settles or hits MAX_STEPS. */
export function descend(terrain: Terrain, optimizer: Optimizer, x: number, y: number): Run {
  const points = new Float32Array((MAX_STEPS + 1) * 3);
  const startLoss = terrain.loss(x, y);
  points[0] = x;
  points[1] = y;
  points[2] = startLoss;

  let mx = 0;
  let my = 0;
  let vx = 0;
  let vy = 0;
  let still = 0;
  let steps = 0;

  for (let t = 1; t <= MAX_STEPS; t++) {
    const [gx, gy] = terrain.gradient(x, y);
    let sx: number;
    let sy: number;
    if (optimizer === "adam") {
      const { lr, beta1, beta2, eps } = ADAM;
      mx = beta1 * mx + (1 - beta1) * gx;
      my = beta1 * my + (1 - beta1) * gy;
      vx = beta2 * vx + (1 - beta2) * gx * gx;
      vy = beta2 * vy + (1 - beta2) * gy * gy;
      sx = (lr * (mx / (1 - beta1 ** t))) / (Math.sqrt(vx / (1 - beta2 ** t)) + eps);
      sy = (lr * (my / (1 - beta1 ** t))) / (Math.sqrt(vy / (1 - beta2 ** t)) + eps);
    } else {
      sx = SGD.lr * gx;
      sy = SGD.lr * gy;
    }
    x = clamp(x - sx);
    y = clamp(y - sy);
    steps = t;
    points[t * 3] = x;
    points[t * 3 + 1] = y;
    points[t * 3 + 2] = terrain.loss(x, y);

    // Settled: the update has been negligible for a while.
    still = Math.hypot(sx, sy) < 2e-4 ? still + 1 : 0;
    if (still >= 15) break;
  }

  return {
    optimizer,
    points: points.slice(0, (steps + 1) * 3),
    steps,
    startLoss,
    endLoss: points[steps * 3 + 2],
  };
}

/**
 * A starting point worth watching: high up, away from the rim, chosen as the
 * highest of a few random candidates.
 */
export function randomStart(terrain: Terrain, rand: () => number = Math.random): [number, number] {
  let best: [number, number] = [0.6, 0.6];
  let bestLoss = -Infinity;
  for (let i = 0; i < 10; i++) {
    const x = (rand() * 2 - 1) * 0.82;
    const y = (rand() * 2 - 1) * 0.82;
    const value = terrain.loss(x, y);
    if (value > bestLoss) {
      best = [x, y];
      bestLoss = value;
    }
  }
  return best;
}

/**
 * A start for the run that plays when a surface first appears: of a few
 * high starting points, the one where the two optimisers' behaviour differs
 * most (Adam ending lower than SGD, then the longer journey).
 */
export function showcaseStart(terrain: Terrain, rand: () => number = Math.random): [number, number] {
  let best: [number, number] = randomStart(terrain, rand);
  let bestScore = -Infinity;
  for (let i = 0; i < 24; i++) {
    const start = randomStart(terrain, rand);
    const adam = descend(terrain, "adam", ...start);
    const sgd = descend(terrain, "sgd", ...start);
    // SGD stalling on a flat top is true to life but makes for a dull first
    // look: both have to go somewhere visible.
    if (travel(sgd) < 0.35 || travel(adam) < 0.35) continue;
    const score =
      3 * (sgd.endLoss - adam.endLoss) + (adam.startLoss - adam.endLoss) + Math.min(sgd.steps, 700) / 1400;
    if (score > bestScore) {
      best = start;
      bestScore = score;
    }
  }
  return best;
}

/** Straight-line distance from a run's start to where it stopped. */
function travel(run: Run) {
  const last = run.steps * 3;
  return Math.hypot(run.points[last] - run.points[0], run.points[last + 1] - run.points[1]);
}
