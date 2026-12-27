"use client";

import { useState, type ReactNode } from "react";
import graph from "../../backpropagation/_figures/figures.module.css";
import { Graph, placer } from "../../backpropagation/_figures/graph";
import { HEAD, TOKENS, X, column } from "./model";
import { Cells, Picks, arrow, largest } from "./parts";

const W = 384;
const H = 232;
const PITCH = 22;

// The token's vector, on the left.
const INPUT = { x: 34, y: 72 };
const MIDDLE = INPUT.y + 2 * PITCH;

// One row for each of the three matrices, and what it makes of the vector.
const ROWS = [42, MIDDLE, 190];
const WEIGHTS = 162;
const RESULT = 312;

const [{ wq, wk, wv, q, k, v }] = HEAD;
const KINDS = [
  { weights: wq, results: q },
  { weights: wk, results: k },
  { weights: wv, results: v },
];
const WEIGHT_MAX = largest(wq, wk, wv);
const RESULT_MAX = largest(q, k, v);
const INPUT_MAX = largest(X);

const at = placer(W, H);

/** A token vector as a matrix of one column. */
const upright = (vector: readonly number[]) => vector.map((value) => [value]);

/**
 * One head's three computations on a token vector: each of its matrices
 * squashes the vector down to a smaller one, the token's query, its key and
 * its value.
 */
export function Projection({
  names,
  tokens,
}: {
  names: {
    input: ReactNode;
    weights: [ReactNode, ReactNode, ReactNode];
    results: [ReactNode, ReactNode, ReactNode];
  };
  // What the row of choices is, for assistive technology.
  tokens: string;
}) {
  const [chosen, setChosen] = useState(TOKENS.length - 1);

  return (
    <div>
      <Graph
        width={W}
        height={H}
        lines={
          <>
            <Cells
              x={INPUT.x}
              y={INPUT.y}
              values={upright(column(X, chosen))}
              max={INPUT_MAX}
              tone={() => "a"}
            />
            {KINDS.map(({ weights, results }, kind) => {
              const y = ROWS[kind];
              return (
                <g key={kind}>
                  <path
                    className={graph.edge}
                    data-tone="a"
                    d={`M${INPUT.x + PITCH + 10} ${MIDDLE}C${INPUT.x + 78} ${MIDDLE} ${WEIGHTS - 62} ${y} ${WEIGHTS - 10} ${y}`}
                  />
                  <Cells x={WEIGHTS} y={y - PITCH} values={weights} max={WEIGHT_MAX} />
                  <path
                    className={graph.edge}
                    d={arrow(WEIGHTS + 4 * PITCH + 12, y, RESULT - 12, y)}
                  />
                  <Cells
                    x={RESULT}
                    y={y - PITCH}
                    values={upright(column(results, chosen))}
                    max={RESULT_MAX}
                    tone={() => "self"}
                  />
                </g>
              );
            })}
          </>
        }
      >
        <span className={graph.label} data-tone="a" style={at(INPUT.x + PITCH / 2, INPUT.y - 16)}>
          {names.input}
        </span>
        {KINDS.map((_, kind) => (
          <span key={kind}>
            <span
              className={graph.label}
              style={at(WEIGHTS + 2 * PITCH, ROWS[kind] - PITCH - 12)}
            >
              {names.weights[kind]}
            </span>
            <span
              className={graph.label}
              data-tone="self"
              style={at(RESULT + PITCH + 22, ROWS[kind])}
            >
              {names.results[kind]}
            </span>
          </span>
        ))}
      </Graph>
      <Picks label={tokens} items={TOKENS} chosen={chosen} onChoose={setChosen} />
    </div>
  );
}
