/**
 * The mathematics behind the post's figures. Nothing in them is drawn by
 * hand: each one evaluates a tiny model on a handful of training examples,
 * and every step it shows is a real gradient step.
 */

import { normalise, type Surface } from "@/lib/terrain";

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

// Two parameters, for the three approaches: the same model with two inputs,
// f(x; θ) = sin(θ₁x₁ + θ₂x₂), and squared loss, on twelve noisy examples.

export type Vector = readonly [number, number];

type PlaneExample = { x: Vector; y: number };

const PLANE: readonly PlaneExample[] = [
  { x: [1.48, 0.32], y: 0.24 },
  { x: [-0.03, -0.95], y: 0.04 },
  { x: [-0.19, -1.5], y: -0.2 },
  { x: [-1.92, 0.66], y: -0.05 },
  { x: [-0.22, -2.05], y: 0.79 },
  { x: [-1.69, -0.49], y: 0.26 },
  { x: [0.25, 0.95], y: -0.79 },
  { x: [2.63, 0.84], y: -0.09 },
  { x: [1.94, -0.34], y: 0.03 },
  { x: [0.31, 1.8], y: -0.73 },
  { x: [-0.66, -2.24], y: 0.35 },
  { x: [-1.57, -0.1], y: 0.17 },
];

export const PLANE_SIZE = PLANE.length;
const PLANE_START: Vector = [-0.7, 0.78];
const PLANE_RATE = 0.45;
const SHUFFLE_SEED = 707196;

const planeInput = ([a, b]: Vector, { x }: PlaneExample) => a * x[0] + b * x[1];

/** The average cost over every example. */
function planeCost(theta: Vector) {
  return mean(PLANE.map((example) => (Math.sin(planeInput(theta, example)) - example.y) ** 2 / 2));
}

/** The gradient of the average cost over some of the examples. */
function planeGradient(theta: Vector, examples: readonly PlaneExample[]): Vector {
  const slopes = examples.map((example) => {
    const input = planeInput(theta, example);
    return (Math.sin(input) - example.y) * Math.cos(input);
  });
  return [
    mean(examples.map(({ x }, i) => slopes[i] * x[0])),
    mean(examples.map(({ x }, i) => slopes[i] * x[1])),
  ];
}

/** The average cost over every example, as a surface to draw. */
export function planeSurface(): Surface {
  const { loss, gradient } = normalise(
    (a, b) => planeCost([a, b]),
    (a, b) => planeGradient([a, b], PLANE),
  );
  // Kept just inside 0 and 1, which are contour levels: a contour through the
  // very top of a hill or bottom of a basin is only a smudge.
  return {
    loss: (a, b) => 0.01 + 0.98 * loss(a, b),
    gradient: (a, b) => {
      const [da, db] = gradient(a, b);
      return [0.98 * da, 0.98 * db];
    },
  };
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
