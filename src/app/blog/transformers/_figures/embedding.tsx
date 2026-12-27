"use client";

import { useState, type ReactNode } from "react";
import graph from "../../backpropagation/_figures/figures.module.css";
import { Graph, placer } from "../../backpropagation/_figures/graph";
import styles from "./figures.module.css";
import { E, IDS, T, TOKENS, VOCAB, W_E, W_POS, X_IN } from "./model";
import { Cells, Hint, Picks, Strip, UP, chevron, largest } from "./parts";

const W = 400;
const H = 178;

const PITCH = 32;
const RISE = 22;
const TOP = 38;
const BOTTOM = TOP + W_E.length * RISE;
const TABLE = 46;
const FOUND = 276;
const LABELS = 20;

const tableX = (column: number) => TABLE + (column + 0.5) * PITCH;
const foundX = (column: number) => FOUND + (column + 0.5) * PITCH;

const at = placer(W, H);

/**
 * The embedding lookup: each input token's vector is the column of the
 * embedding matrix that matches its ID, copied out.
 */
export function EmbeddingLookup({
  names,
  hint,
}: {
  names: { table: ReactNode; found: ReactNode };
  hint: ReactNode;
}) {
  const [chosen, setChosen] = useState(0);
  const source = IDS[chosen] - 1;
  const [from, to] = [tableX(source), foundX(chosen)];

  return (
    <div>
      <Graph
        width={W}
        height={H}
        lines={
          <>
            <Cells
              x={TABLE}
              y={TOP}
              values={W_E}
              pitch={PITCH}
              rise={RISE}
              tone={(_, column) => (column === source ? "a" : undefined)}
            />
            <Cells
              x={FOUND}
              y={TOP}
              values={E}
              max={largest(W_E)}
              pitch={PITCH}
              rise={RISE}
              tone={(_, column) => (column === chosen ? "self" : undefined)}
            />
            <path
              className={graph.edge}
              data-tone="a"
              d={`M${from} ${BOTTOM + 8}C${from} ${H + 6} ${to} ${H + 6} ${to} ${BOTTOM + 9}${chevron(to, BOTTOM + 8, UP)}`}
            />
          </>
        }
      >
        {VOCAB.map((token, column) => (
          <span
            key={column}
            className={styles.word}
            data-small=""
            data-tone={column === source ? "a" : undefined}
            style={at(tableX(column), LABELS)}
          >
            {token}
          </span>
        ))}
        {TOKENS.map((token, column) => (
          <button
            key={column}
            type="button"
            className={styles.word}
            data-small=""
            style={at(foundX(column), LABELS)}
            aria-pressed={column === chosen}
            onClick={() => setChosen(column)}
          >
            {token}
          </button>
        ))}
        <span className={graph.label} style={at(TABLE - 26, (TOP + BOTTOM) / 2)}>
          {names.table}
        </span>
        <span className={graph.label} style={at(FOUND + T * PITCH + 18, (TOP + BOTTOM) / 2)}>
          {names.found}
        </span>
      </Graph>
      <Hint>{hint}</Hint>
    </div>
  );
}

/**
 * The positional embedding: the first T columns of its matrix, added onto
 * the token embeddings. The columns after them are for positions that this
 * input doesn't reach.
 */
export function PositionalEmbedding({
  names,
  formula,
  tokens,
}: {
  names: { embedded: ReactNode; positions: ReactNode; sum: ReactNode };
  formula: ReactNode;
  // What the row of choices is, for assistive technology.
  tokens: string;
}) {
  const [chosen, setChosen] = useState(0);
  const max = largest(X_IN);

  return (
    <div>
      {formula}
      <div className="mt-5">
        <Strip
          pieces={[
            {
              values: E,
              max,
              name: names.embedded,
              tone: (_, column) => (column === chosen ? "a" : undefined),
            },
            { sign: "+" },
            {
              values: W_POS,
              max,
              name: names.positions,
              tone: (_, column) => (column === chosen ? "b" : column < T ? undefined : "off"),
            },
            { sign: "=" },
            {
              values: X_IN,
              max,
              name: names.sum,
              tone: (_, column) => (column === chosen ? "self" : undefined),
            },
          ]}
        />
      </div>
      <Picks label={tokens} items={TOKENS} chosen={chosen} onChoose={setChosen} />
    </div>
  );
}
