/**
 * The mathematics behind the post's figures. Nothing in them is drawn by
 * hand: each one evaluates a tiny model on a handful of training examples,
 * and every step it shows is a real gradient step.
 */

type Point = readonly [number, number];

const mean = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length;
const dot = (a: readonly number[], b: readonly number[]) =>
  a.reduce((sum, value, k) => sum + value * b[k], 0);

// One parameter, for the cost curves: the model is f(x; θ) = sin(θx) with
// squared loss. The first two examples want θ on opposite sides of zero, so
// the lowest point of the average suits neither of them perfectly.

export const THETA_MIN = -2.75;
export const THETA_MAX = 2.7;

/** Each training example as [input, label]. */
export const EXAMPLES: readonly Point[] = [
  [0.6, -0.4],
  [0.5, 0.6],
  [1.7, -0.5],
];

/** L_i(θ), the cost function of one example. */
export function exampleCost([x, y]: Point, theta: number) {
  return (Math.sin(theta * x) - y) ** 2 / 2;
}

/** C(θ), the average of the per-example cost functions. */
export function averageCost(theta: number) {
  return mean(EXAMPLES.map((example) => exampleCost(example, theta)));
}

/** dC/dθ, the average of the per-example gradients. */
export function averageSlope(theta: number) {
  return mean(EXAMPLES.map(([x, y]) => (Math.sin(theta * x) - y) * x * Math.cos(theta * x)));
}

// Two parameters, for the three approaches: a linear model
// f(x; θ) = θ₁x₁ + θ₂x₂ with squared loss, on twelve noisy examples.

export type Vector = readonly [number, number];

type PlaneExample = { x: Vector; y: number };

const PLANE: readonly PlaneExample[] = [
  { x: [0.98, -0.35], y: 1.32 },
  { x: [1.16, -0.30], y: 0.55 },
  { x: [0.89, -0.04], y: 1.12 },
  { x: [0.92, 0.07], y: 0.21 },
  { x: [0.68, 0.36], y: 0.66 },
  { x: [0.36, 0.41], y: -0.48 },
  { x: [0.18, 0.69], y: 0.09 },
  { x: [-0.17, 0.62], y: -0.98 },
  { x: [-0.36, 0.72], y: -0.34 },
  { x: [-0.73, 0.74], y: -1.45 },
  { x: [-0.72, 0.51], y: -0.45 },
  { x: [-1.08, 0.57], y: -1.58 },
];

export const PLANE_SIZE = PLANE.length;
export const PLANE_START: Vector = [-1.4, 0.75];
const PLANE_RATE = 0.36;
const SHUFFLE_SEED = 795;

/** The gradient of the average cost over some of the examples. */
function planeGradient([a, b]: Vector, examples: readonly PlaneExample[]): Vector {
  const errors = examples.map(({ x, y }) => a * x[0] + b * x[1] - y);
  return [
    mean(examples.map(({ x }, i) => errors[i] * x[0])),
    mean(examples.map(({ x }, i) => errors[i] * x[1])),
  ];
}

/**
 * The shape of the average cost over every example. It is a quadratic bowl,
 * so its contours are ellipses around its lowest point: `axes` are their
 * half-widths for one unit of cost above the minimum, and `angle` the
 * direction of the first, in degrees.
 */
export const BOWL = (() => {
  const aa = mean(PLANE.map(({ x }) => x[0] * x[0]));
  const bb = mean(PLANE.map(({ x }) => x[1] * x[1]));
  const ab = mean(PLANE.map(({ x }) => x[0] * x[1]));
  const ya = mean(PLANE.map(({ x, y }) => x[0] * y));
  const yb = mean(PLANE.map(({ x, y }) => x[1] * y));
  const det = aa * bb - ab * ab;
  const center: Vector = [(bb * ya - ab * yb) / det, (aa * yb - ab * ya) / det];
  const middle = (aa + bb) / 2;
  const spread = Math.hypot((aa - bb) / 2, ab);
  return {
    center,
    axes: [Math.sqrt(2 / (middle + spread)), Math.sqrt(2 / (middle - spread))] as Vector,
    angle: (Math.atan2(2 * ab, aa - bb) / 2) * (180 / Math.PI),
  };
})();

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

/**
 * Every point gradient descent visits from PLANE_START, reshuffling the
 * examples at the start of each epoch and stepping after every `batch` of
 * them. All of them make one full-batch run, and one makes it stochastic.
 */
export function descendPlane(batch: number, epochs: number): Vector[] {
  const rand = random(SHUFFLE_SEED);
  const path: Vector[] = [PLANE_START];
  let [a, b] = PLANE_START;
  for (let epoch = 0; epoch < epochs; epoch++) {
    const order = shuffled(PLANE, rand);
    for (let i = 0; i < order.length; i += batch) {
      const [ga, gb] = planeGradient([a, b], order.slice(i, i + batch));
      a -= PLANE_RATE * ga;
      b -= PLANE_RATE * gb;
      path.push([a, b]);
    }
  }
  return path;
}

// Many parameters, for training against validation loss: a curve built from
// waves of rising frequency, fitted to nine noisy examples by full-batch
// gradient descent. The slow waves are learned first, which finds the
// pattern; the fast ones come later, and bend the curve to the noise.

export const TRAINING: readonly Point[] = [
  [-0.83, -1.07],
  [-0.68, -0.14],
  [-0.44, -0.49],
  [-0.18, -0.5],
  [-0.06, 0.43],
  [0.17, 0.73],
  [0.34, 0.38],
  [0.59, 0.78],
  [0.78, 0.51],
];

/** Held out: these only ever measure the model, and never change it. */
export const VALIDATION: readonly Point[] = [
  [-0.85, -1.13],
  [-0.66, -0.73],
  [-0.38, -0.36],
  [-0.27, -0.26],
  [0.01, 0.1],
  [0.12, 0.68],
  [0.36, 0.63],
  [0.66, 1.16],
  [0.84, 0.27],
];

// Random starting weights: a constant, then a cosine and a sine per wave.
const INITIAL = [
  -0.25, 0.04, 0.07, 0.19, -0.16, 0.07, -0.34, 0.18, -0.3, -0.18, 0.38, -0.04, 0.1, -0.09, 0.3,
];
const WAVES = (INITIAL.length - 1) / 2;
const WAVE_RATE = 0.5;

function waves(x: number) {
  const values = [1];
  for (let k = 1; k <= WAVES; k++) {
    const angle = (k * Math.PI * x) / 1.5;
    const size = k ** -1.3;
    values.push(size * Math.cos(angle), size * Math.sin(angle));
  }
  return values;
}

/** What the model predicts for an input, with the given weights. */
export const predict = (weights: readonly number[], x: number) => dot(weights, waves(x));

const averageLoss = (weights: readonly number[], points: readonly Point[]) =>
  mean(points.map(([x, y]) => (predict(weights, x) - y) ** 2 / 2));

export type Epoch = { weights: readonly number[]; training: number; validation: number };

/** Trains the model, recording its weights and both losses after every epoch. */
export function train(epochs: number): Epoch[] {
  const inputs = TRAINING.map(([x]) => waves(x));
  let weights: readonly number[] = INITIAL;
  const history: Epoch[] = [];
  for (let epoch = 1; epoch <= epochs; epoch++) {
    const errors = inputs.map((input, i) => dot(weights, input) - TRAINING[i][1]);
    weights = weights.map(
      (weight, k) => weight - WAVE_RATE * mean(inputs.map((input, i) => errors[i] * input[k])),
    );
    history.push({
      weights,
      training: averageLoss(weights, TRAINING),
      validation: averageLoss(weights, VALIDATION),
    });
  }
  return history;
}
