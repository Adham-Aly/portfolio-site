"use client";

import { useState, type CSSProperties, type ReactNode } from "react";
import graph from "../../backpropagation/_figures/figures.module.css";
import { Graph, placer } from "../../backpropagation/_figures/graph";
import styles from "./figures.module.css";
import { DELTA_X, HEAD, TOKENS, W_O, Z_TALL, transpose } from "./model";
import { Cells, Hint, Picks, Strip, largest } from "./parts";

const [{ q, k, v, scores, attention, z }] = HEAD;

// The scores as a product: the matrix of keys sits over its columns, and the
// matrix of queries, turned on its side, beside its rows.
const W = 262;
const H = 206;
const WIDE = 34;
const NARROW = 22;
const QUERIES = { x: 36, y: 96 };
const KEYS = { x: 116, y: 30 };
const SCORES = { x: KEYS.x, y: QUERIES.y };

const Q_ROWS = transpose(q);
const VECTOR_MAX = largest(q, k);

const at = placer(W, H);

/**
 * The scores matrix as a matrix multiplication: each score is one row of
 * queries-as-rows times one column of keys-as-columns.
 */
export function ScoresProduct({
  names,
  hint,
}: {
  names: { queries: ReactNode; keys: ReactNode; scores: ReactNode };
  hint: ReactNode;
}) {
  const [[row, col], setChosen] = useState([2, 1]);

  return (
    <div>
      <Graph
        width={W}
        height={H}
        lines={
          <>
            <Cells
              x={QUERIES.x}
              y={QUERIES.y}
              values={Q_ROWS}
              max={VECTOR_MAX}
              pitch={NARROW}
              rise={WIDE}
              tone={(r) => (r === row ? "a" : undefined)}
            />
            <Cells
              x={KEYS.x}
              y={KEYS.y}
              values={k}
              max={VECTOR_MAX}
              pitch={WIDE}
              rise={NARROW}
              tone={(_, c) => (c === col ? "b" : undefined)}
            />
            <Cells
              x={SCORES.x}
              y={SCORES.y}
              values={scores}
              pitch={WIDE}
              tone={(r, c) => (r === row && c === col ? "self" : undefined)}
            />
          </>
        }
      >
        <span className={graph.label} style={at(QUERIES.x + NARROW, QUERIES.y - 15)}>
          {names.queries}
        </span>
        <span className={graph.label} style={at(KEYS.x - 24, KEYS.y + NARROW)}>
          {names.keys}
        </span>
        <span className={graph.label} style={at(SCORES.x + 3 * WIDE + 22, SCORES.y + 1.5 * WIDE)}>
          {names.scores}
        </span>
        {TOKENS.map((query, t) =>
          TOKENS.map((key, j) => (
            <button
              key={`${t} ${j}`}
              type="button"
              className={styles.hit}
              style={
                {
                  ...at(SCORES.x + (j + 0.5) * WIDE, SCORES.y + (t + 0.5) * WIDE),
                  "--size": WIDE - 4,
                } as CSSProperties
              }
              aria-label={`The score of the query of “${query}” with the key of “${key}”`}
              aria-pressed={t === row && j === col}
              onClick={() => setChosen([t, j])}
            />
          )),
        )}
      </Graph>
      <Hint>{hint}</Hint>
    </div>
  );
}

const WEIGHTS_BY_COLUMN = transpose(attention);

/**
 * A head's blends as a matrix multiplication: column t of the transposed
 * attention matrix holds token t's weights, and they blend the columns of
 * values into column t of the result.
 */
export function BlendProduct({
  names,
  tokens,
}: {
  names: { values: ReactNode; weights: ReactNode; blends: ReactNode };
  // What the row of choices is, for assistive technology.
  tokens: string;
}) {
  const [chosen, setChosen] = useState(TOKENS.length - 1);
  const max = largest(v, z);

  return (
    <div>
      <Strip
        pitch={26}
        pieces={[
          {
            values: v,
            max,
            name: names.values,
            tone: (_, column) => (column <= chosen ? "a" : undefined),
          },
          { sign: "×" },
          {
            values: WEIGHTS_BY_COLUMN,
            max: 1,
            name: names.weights,
            tone: (_, column) => (column === chosen ? "b" : undefined),
          },
          { sign: "=" },
          {
            values: z,
            max,
            name: names.blends,
            tone: (_, column) => (column === chosen ? "self" : undefined),
          },
        ]}
      />
      <Picks label={tokens} items={TOKENS} chosen={chosen} onChoose={setChosen} />
    </div>
  );
}

const HEAD_ROWS = Z_TALL.length / HEAD.length;

/**
 * Every head's contribution in one multiplication: the wide matrix holds
 * each head's output matrix side by side, the tall one each head's blends on
 * top of each other, and their product is already the sum over the heads.
 */
export function HeadsCombine({
  names,
  formula,
  tokens,
}: {
  names: { outputs: ReactNode; blends: ReactNode; change: ReactNode };
  formula: ReactNode;
  // What the row of choices is, for assistive technology.
  tokens: string;
}) {
  const [chosen, setChosen] = useState(TOKENS.length - 1);

  return (
    <div>
      {formula}
      <div className="mt-5">
        <Strip
          pitch={24}
          pieces={[
            {
              values: W_O,
              name: names.outputs,
              splitColumns: [HEAD_ROWS],
              tone: (_, column) => (column < HEAD_ROWS ? "a" : "b"),
            },
            { sign: "×" },
            {
              values: Z_TALL,
              name: names.blends,
              splitRows: [HEAD_ROWS],
              tone: (row, column) =>
                column === chosen ? (row < HEAD_ROWS ? "a" : "b") : undefined,
            },
            { sign: "=" },
            {
              values: DELTA_X,
              name: names.change,
              tone: (_, column) => (column === chosen ? "self" : undefined),
            },
          ]}
        />
      </div>
      <Picks label={tokens} items={TOKENS} chosen={chosen} onChoose={setChosen} />
    </div>
  );
}
