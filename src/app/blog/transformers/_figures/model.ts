/**
 * The mathematics behind the post's figures. Nothing in them is drawn by
 * hand: they all show one inference round of the same tiny transformer, on
 * the post's own example, "The sky is". Its embedding matrices are the ones
 * written out in the post; the rest of its weights are chosen here.
 *
 * The model has one block and two heads, with d_model = 4, d_head = 2 and
 * d_mlp = 8, so that every matrix is small enough to draw cell by cell, and
 * every query, key and value is an arrow in a plane.
 */

/** A matrix as its rows. A token's vector is always a column. */
export type Matrix = readonly (readonly number[])[];

// Positions on a drawing are rounded: the server and the browser can disagree
// about the last digits of an exponential, and their markup has to match.
const round = (value: number) => Math.round(value * 1e4) / 1e4;
const rounded = (m: Matrix): Matrix => m.map((row) => row.map(round));

export const transpose = (m: Matrix): Matrix => m[0].map((_, j) => m.map((row) => row[j]));
export const column = (m: Matrix, j: number) => m.map((row) => row[j]);

function multiply(a: Matrix, b: Matrix): Matrix {
  return a.map((row) => b[0].map((_, j) => row.reduce((sum, value, k) => sum + value * b[k][j], 0)));
}

function add(a: Matrix, b: Matrix): Matrix {
  return a.map((row, i) => row.map((value, j) => value + b[i][j]));
}

/** One matrix on top of another. */
const stack = (...parts: Matrix[]): Matrix => parts.flat();
/** One matrix beside another. */
const beside = (...parts: Matrix[]): Matrix => parts[0].map((_, i) => parts.flatMap((m) => m[i]));

/** The inverse of a small square matrix, by Gauss-Jordan elimination. */
function inverse(m: Matrix): Matrix {
  const n = m.length;
  const a = m.map((row, i) => [...row, ...row.map((_, j) => (i === j ? 1 : 0))]);
  for (let i = 0; i < n; i++) {
    let pivot = i;
    for (let r = i + 1; r < n; r++) if (Math.abs(a[r][i]) > Math.abs(a[pivot][i])) pivot = r;
    [a[i], a[pivot]] = [a[pivot], a[i]];
    const scale = a[i][i];
    a[i] = a[i].map((value) => value / scale);
    for (let r = 0; r < n; r++) {
      if (r === i) continue;
      const factor = a[r][i];
      a[r] = a[r].map((value, c) => value - factor * a[i][c]);
    }
  }
  return a.map((row) => row.slice(n));
}

/**
 * The weights that turn the columns of `from` into the columns of `into`.
 * It is how the heads and the unembedding below are given what they should
 * compute rather than their weights: `from` has independent columns, so
 * weights that do it exactly always exist.
 */
function weightsFor(into: Matrix, from: Matrix): Matrix {
  const t = transpose(from);
  return multiply(into, multiply(inverse(multiply(t, from)), t));
}

/** mulberry32, so the made-up weights are the same on every machine. */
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

function randomMatrix(rows: number, columns: number, size: number, rand: () => number): Matrix {
  return Array.from({ length: rows }, () =>
    Array.from({ length: columns }, () => (rand() * 2 - 1) * size),
  );
}

// Tokenization and embedding, exactly as the post writes them out.

/** The vocabulary list. A token's ID is its place in it, counted from 1. */
export const VOCAB = ["is", "sky", "blue", "The", "."] as const;

/** The input text, already split into tokens. */
export const TOKENS = ["The", "sky", "is"] as const;
export const IDS = TOKENS.map((token) => VOCAB.indexOf(token) + 1);

export const T = TOKENS.length;
export const D_MODEL = 4;
export const D_HEAD = 2;
export const HEADS = 2;
export const D_MLP = 8;
/** The most tokens the model can take in. */
export const T_MAX = 8;

export const W_E: Matrix = [
  [2, -1, 1, 1, 0],
  [0, 1, 2, 1, 0],
  [1, 0, 0, 0, 1],
  [3, 3, 1, 1, 0],
];

/** Its first three columns are the post's; the rest are never reached. */
export const W_POS: Matrix = [
  [0, 0, 0, 1, 0, 1, 0, 1],
  [1, 0, 0, 0, 1, 1, 0, 0],
  [0, 1, 1, 0, 0, 1, 1, 0],
  [0, 0, 1, 1, 1, 0, 1, 1],
];

export const E: Matrix = W_E.map((row) => IDS.map((id) => row[id - 1]));
const W_POS_USED: Matrix = W_POS.map((row) => row.slice(0, T));
export const X_IN = add(E, W_POS_USED);

// The transformer block.

const EPSILON = 1e-5;

/** What LayerNorm does to one token vector, a step at a time. */
export function layerNormSteps(x: readonly number[], gamma: readonly number[], beta: readonly number[]) {
  const mean = x.reduce((sum, value) => sum + value, 0) / x.length;
  const centred = x.map((value) => value - mean);
  const spread = Math.sqrt(centred.reduce((sum, value) => sum + value ** 2, 0) / x.length);
  const scaled = centred.map((value) => value / Math.sqrt(spread ** 2 + EPSILON));
  return { mean, spread, centred, scaled, out: scaled.map((value, r) => gamma[r] * value + beta[r]) };
}

function layerNorm(x: Matrix, gamma: readonly number[], beta: readonly number[]): Matrix {
  return transpose(x[0].map((_, t) => layerNormSteps(column(x, t), gamma, beta).out));
}

export const GAMMA_ATTN = [1.15, 0.85, 1, 1.1];
export const BETA_ATTN = [0.1, -0.15, 0.05, 0.2];
const ONES = [1, 1, 1, 1];
const ZEROS = [0, 0, 0, 0];

export const X = layerNorm(X_IN, GAMMA_ATTN, BETA_ATTN);

/**
 * Each head, given as the query, key and value it should find for each of
 * the three tokens (one column per token). In the first head, "is" asks for
 * the thing that it is about, and "sky" answers; in the second, it mostly
 * looks back to where the sentence began.
 */
const HEAD_VECTORS = [
  {
    queries: [
      [0.8, -0.2, 1.6],
      [-0.5, 1.3, 0.6],
    ],
    keys: [
      [-0.3, 1, -0.6],
      [0.9, 0.3, -0.7],
    ],
    values: [
      [0.9, -0.4, 0.6],
      [0.5, 1.1, -0.7],
    ],
  },
  {
    queries: [
      [0.5, 0.2, -1.2],
      [0.5, -1, 0.7],
    ],
    keys: [
      [-1.1, 0.4, -0.2],
      [0.8, -0.9, 0.5],
    ],
    values: [
      [-0.7, 0.8, 0.3],
      [0.6, 0.9, -1],
    ],
  },
] as const;

function softmax(values: readonly number[]) {
  const top = Math.max(...values);
  const powers = values.map((value) => Math.exp(value - top));
  const total = powers.reduce((sum, value) => sum + value, 0);
  return powers.map((value) => value / total);
}

export type Head = {
  wq: Matrix;
  wk: Matrix;
  wv: Matrix;
  /** d_head × T: column t is token t's query, key or value. */
  q: Matrix;
  k: Matrix;
  v: Matrix;
  /** T × T: row t is token t's query, and column j is token j's key. */
  scores: Matrix;
  scaled: Matrix;
  /** The same, with -Infinity wherever j > t. */
  masked: Matrix;
  attention: Matrix;
  /** d_head × T: column t is the blend of values that token t takes. */
  z: Matrix;
};

function runHead({ queries, keys, values }: (typeof HEAD_VECTORS)[number]): Head {
  const [wq, wk, wv] = [queries, keys, values].map((target) => weightsFor(target, X));
  const [q, k, v] = [wq, wk, wv].map((weights) => multiply(weights, X));
  const scores = multiply(transpose(q), k);
  const scaled = scores.map((row) => row.map((score) => score / Math.sqrt(D_HEAD)));
  const masked = scaled.map((row, t) => row.map((score, j) => (j > t ? -Infinity : score)));
  const attention = masked.map((row) => softmax(row));
  const z = multiply(v, transpose(attention));
  return {
    wq: rounded(wq),
    wk: rounded(wk),
    wv: rounded(wv),
    q: rounded(q),
    k: rounded(k),
    v: rounded(v),
    scores: rounded(scores),
    scaled: rounded(scaled),
    masked: rounded(masked),
    attention: rounded(attention),
    z: rounded(z),
  };
}

export const HEAD = HEAD_VECTORS.map(runHead);

/** Each head's output matrix: side by side, they are the wide W^O. */
export const W_O_PARTS: readonly Matrix[] = [
  [
    [0.6, -0.2],
    [-0.3, 0.8],
    [0.5, 0.4],
    [-0.7, 0.3],
  ],
  [
    [-0.4, 0.5],
    [0.7, 0.2],
    [-0.2, -0.6],
    [0.3, 0.9],
  ],
];
export const W_O = beside(...W_O_PARTS);
/** Every head's Z, one on top of the other. */
export const Z_TALL = stack(...HEAD.map((head) => head.z));
/** What each head alone would add onto the token vectors. */
export const DELTA_PARTS = HEAD.map((head, i) => rounded(multiply(W_O_PARTS[i], head.z)));
export const DELTA_X = rounded(multiply(W_O, Z_TALL));
export const X_MID = rounded(add(X_IN, DELTA_X));

const rand = random(20261227);
export const W_IN = rounded(randomMatrix(D_MLP, D_MODEL, 0.9, rand));
export const B_IN = Array.from({ length: D_MLP }, () => round((rand() * 2 - 1) * 0.4));
export const W_OUT = rounded(randomMatrix(D_MODEL, D_MLP, 0.6, rand));
export const B_OUT = Array.from({ length: D_MODEL }, () => round((rand() * 2 - 1) * 0.3));

export const Y = rounded(layerNorm(X_MID, ONES, ZEROS));
/** The hidden layer before its activation function, and after it. */
export const U = rounded(multiply(W_IN, Y).map((row, r) => row.map((value) => value + B_IN[r])));
export const H = U.map((row) => row.map((value) => Math.max(0, value)));
export const M = rounded(multiply(W_OUT, H).map((row, r) => row.map((value) => value + B_OUT[r])));
export const X_OUT = rounded(add(X_MID, M));

// From the last block to the next token.

export const F = rounded(layerNorm(X_OUT, ONES, ZEROS));

/**
 * The logits the model should end on: a row per token of the vocabulary
 * list, and a column per input token. Each column favours the token that
 * really does come next in "The sky is blue."
 */
const LOGIT_TARGETS: Matrix = [
  [0.2, 2.8, -0.8],
  [2.6, -0.9, 0.3],
  [0.9, 0.6, 2.4],
  [-1, -1.2, 0.1],
  [-0.8, 0.5, 0.6],
];
export const W_U = rounded(weightsFor(LOGIT_TARGETS, F));
export const LOGITS = rounded(multiply(W_U, F));

/** The probabilities of one column of logits, at a temperature. */
export function probabilities(logits: readonly number[], temperature = 1) {
  return softmax(logits.map((logit) => logit / temperature));
}

export const P = rounded(transpose(transpose(LOGITS).map((logits) => probabilities(logits))));

/** The token that really comes after each input token, as a row of P. */
export const NEXT = [VOCAB.indexOf("sky"), VOCAB.indexOf("is"), VOCAB.indexOf("blue")];

// A longer sentence, for the figures about which tokens attend to which. It
// begins with the same three tokens, and because no token can attend to one
// after it, they attend to each other exactly as they do above. The weights
// of the tokens after them are chosen here, in the same spirit.

export const SENTENCE = ["The", "sky", "is", "blue", "and", "the", "grass", "is"] as const;

const LATER_WEIGHTS: readonly (readonly (readonly number[])[])[] = [
  [
    [0.05, 0.66, 0.17, 0.12],
    [0.04, 0.28, 0.14, 0.34, 0.2],
    [0.06, 0.06, 0.04, 0.06, 0.22, 0.56],
    [0.03, 0.16, 0.03, 0.05, 0.05, 0.3, 0.38],
    [0.02, 0.1, 0.03, 0.04, 0.02, 0.05, 0.68, 0.06],
  ],
  [
    [0.1, 0.12, 0.55, 0.23],
    [0.08, 0.1, 0.12, 0.5, 0.2],
    [0.3, 0.34, 0.04, 0.04, 0.08, 0.2],
    [0.04, 0.4, 0.06, 0.1, 0.06, 0.12, 0.22],
    [0.04, 0.06, 0.14, 0.58, 0.04, 0.03, 0.05, 0.06],
  ],
];

/** For each head, row t is how much token t of the sentence attends to each token up to it. */
export const SENTENCE_ATTENTION = HEAD.map((head, i) => [
  ...head.attention.map((row, t) => row.slice(0, t + 1)),
  ...LATER_WEIGHTS[i],
]);

/** The smallest and largest entries of a matrix (ignoring infinities). */
export function extent(...matrices: Matrix[]): [number, number] {
  const values = matrices.flat(2).filter(Number.isFinite);
  return [Math.min(...values), Math.max(...values)];
}
