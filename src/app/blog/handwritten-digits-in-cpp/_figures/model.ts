/**
 * The mathematics behind the mini-batch figure. As in the Gradient Descent
 * post, nothing in it is drawn by hand: a tiny model with two parameters,
 * f(x; θ) = θ₁x₁ + θ₂x₂, learns twelve examples with squared loss,
 * L_i(θ) = ½(f(x_i; θ) − y_i)², by mini-batch gradient descent, and every
 * arrow the figure draws is a real gradient.
 */

export type Vector = readonly [number, number];

type Example = { x: Vector; y: number };

const EXAMPLES: readonly Example[] = [
  { x: [-0.23, 0.77], y: 0.31 },
  { x: [0.72, -0.29], y: 0.59 },
  { x: [0.19, 0.69], y: -0.66 },
  { x: [0.93, -0.07], y: 0.06 },
  { x: [0.17, 0.54], y: -0.04 },
  { x: [0.13, 0.47], y: 0.13 },
  { x: [-0.42, 0.5], y: -0.19 },
  { x: [0.88, 0.2], y: -0.29 },
  { x: [1.13, 0.14], y: 0.63 },
  { x: [-0.91, 0.51], y: -0.14 },
  { x: [-1.02, -0.39], y: -0.05 },
  { x: [0.87, 0.46], y: 0.13 },
];

export const SIZE = EXAMPLES.length;
export const BATCH = 4;
export const BATCHES_PER_EPOCH = SIZE / BATCH;
const RATE = 1;
const START: Vector = [-1.05, 0.5];
const SHUFFLE_SEED = 6915;

const dot = (a: Vector, b: Vector) => a[0] * b[0] + a[1] * b[1];
const mean = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length;

/** ∇L_i(θ), the gradient of one example's cost. */
function gradient(theta: Vector, { x, y }: Example): Vector {
  const error = dot(theta, x) - y;
  return [error * x[0], error * x[1]];
}

/** mulberry32, so the shuffles are the same on the server and in the browser. */
function random(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffled<Item>(items: readonly Item[], rand: () => number) {
  const order = [...items];
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order;
}

export type Batch = {
  /** Where the parameters are while the batch is gathered. */
  from: Vector;
  /**
   * Each example's gradient, in the order the batch adds them up, scaled by
   * the step size η / |B|: their sum is the step, the other way round.
   */
  pieces: Vector[];
  /** Where the step takes the parameters. */
  to: Vector;
};

/**
 * Mini-batch gradient descent from START: the examples are reshuffled at the
 * start of every epoch and split into batches, and each batch's gradient is
 * the sum of its examples' gradients, stepped against at η / |B|.
 */
export function descend(epochs: number): Batch[] {
  const rand = random(SHUFFLE_SEED);
  const batches: Batch[] = [];
  let theta = START;
  for (let epoch = 0; epoch < epochs; epoch++) {
    const order = shuffled(EXAMPLES, rand);
    for (let i = 0; i < SIZE; i += BATCH) {
      const pieces = order.slice(i, i + BATCH).map((example): Vector => {
        const [a, b] = gradient(theta, example);
        return [(RATE / BATCH) * a, (RATE / BATCH) * b];
      });
      const to: Vector = [
        theta[0] - pieces.reduce((sum, [a]) => sum + a, 0),
        theta[1] - pieces.reduce((sum, [, b]) => sum + b, 0),
      ];
      batches.push({ from: theta, pieces, to });
      theta = to;
    }
  }
  return batches;
}

/**
 * Contours of the average cost over every example, C(θ), which for this
 * model is a bowl with elliptical contours around its lowest point. Each is a
 * closed list of points; `levels` are heights above the lowest point, as
 * fractions of the starting point's.
 */
export function contours(levels: readonly number[], samples = 96): Vector[][] {
  // C(θ) − C(θ*) = ½ (θ − θ*)ᵀ A (θ − θ*), with A the average of x xᵀ.
  const xx = mean(EXAMPLES.map(({ x }) => x[0] * x[0]));
  const xy = mean(EXAMPLES.map(({ x }) => x[0] * x[1]));
  const yy = mean(EXAMPLES.map(({ x }) => x[1] * x[1]));
  const bx = mean(EXAMPLES.map(({ x, y }) => y * x[0]));
  const by = mean(EXAMPLES.map(({ x, y }) => y * x[1]));
  const det = xx * yy - xy * xy;
  const lowest: Vector = [(yy * bx - xy * by) / det, (xx * by - xy * bx) / det];

  // A's eigenvalues and the direction of the first eigenvector.
  const half = (xx + yy) / 2;
  const spread = Math.hypot((xx - yy) / 2, xy);
  const [big, small] = [half + spread, half - spread];
  const angle = Math.atan2(2 * xy, xx - yy) / 2;
  const [c, s] = [Math.cos(angle), Math.sin(angle)];

  const offset: Vector = [START[0] - lowest[0], START[1] - lowest[1]];
  const start = (xx * offset[0] ** 2 + 2 * xy * offset[0] * offset[1] + yy * offset[1] ** 2) / 2;

  return levels.map((level) => {
    const height = level * start;
    const [u, v] = [Math.sqrt((2 * height) / big), Math.sqrt((2 * height) / small)];
    return Array.from({ length: samples }, (_, i): Vector => {
      const t = (2 * Math.PI * i) / samples;
      const [a, b] = [u * Math.cos(t), v * Math.sin(t)];
      return [lowest[0] + a * c - b * s, lowest[1] + a * s + b * c];
    });
  });
}
