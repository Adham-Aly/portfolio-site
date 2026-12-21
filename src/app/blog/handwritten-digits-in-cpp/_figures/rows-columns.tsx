"use client";

import { useState, type ReactNode } from "react";
import graph from "../../backpropagation/_figures/figures.module.css";
import { Graph, Swap, type Tone } from "../../backpropagation/_figures/graph";
import styles from "./figures.module.css";

const W = 420;
const H = 196;

// Two layers and the weights between them: four neurons feeding three. The
// same weights are drawn again as the matrix that holds them, a row for each
// neuron of the right-hand layer and a column for each of the left-hand one.
const LEFT_X = 30;
const RIGHT_X = 178;
const LEFT_Y = [38, 78, 118, 158];
const RIGHT_Y = [58, 98, 138];
const RADIUS = 7;

const PITCH = 26;
const MATRIX_X = 276; // the first column
const MATRIX_Y = 98 - PITCH; // the first row
const ENTRY = 4.6;
const cellX = (column: number) => MATRIX_X + column * PITCH;
const cellY = (row: number) => MATRIX_Y + row * PITCH;
const MATRIX_RIGHT = cellX(LEFT_Y.length - 1);
const MATRIX_BOTTOM = cellY(RIGHT_Y.length - 1);

// The neuron whose weighted sum the forward pass computes, on the right, and
// the one whose adjoint the backward pass computes, on the left.
const ROW = 1;
const COLUMN = 1;

export type Pass = "forward" | "backward";

/** What each pass lights up: the weight from left neuron k to right neuron j. */
function uses(pass: Pass, j: number, k: number) {
  return pass === "forward" ? j === ROW : k === COLUMN;
}

/**
 * The weights between two layers, as edges and as a matrix. The forward pass
 * computes a neuron from the weights coming into it, which are a row of the
 * matrix; the backward pass computes an adjoint from the weights going out of
 * a neuron, which are a column.
 */
export function RowsColumns({
  names,
  readouts,
  hint,
}: {
  names: Record<Pass, string>;
  readouts: Record<Pass, ReactNode>;
  hint: ReactNode;
}) {
  const [pass, setPass] = useState<Pass>("forward");
  const left = (k: number): Tone | undefined =>
    pass === "backward" ? (k === COLUMN ? "self" : undefined) : "a";
  const right = (j: number): Tone | undefined =>
    pass === "forward" ? (j === ROW ? "self" : undefined) : "a";

  // The row or column being read, outlined.
  const band =
    pass === "forward"
      ? { x: MATRIX_X - 13, y: cellY(ROW) - 11, width: MATRIX_RIGHT - MATRIX_X + 26, height: 22 }
      : { x: cellX(COLUMN) - 11, y: MATRIX_Y - 13, width: 22, height: MATRIX_BOTTOM - MATRIX_Y + 26 };

  return (
    <div>
      <div
        role="group"
        aria-label="Pass"
        className="flex flex-wrap items-baseline justify-center gap-x-6 gap-y-3"
      >
        {(Object.keys(names) as Pass[]).map((key) => (
          <button
            key={key}
            type="button"
            className={graph.pick}
            aria-pressed={key === pass}
            onClick={() => setPass(key)}
          >
            {names[key]}
          </button>
        ))}
      </div>

      <div className="mt-7">
        <Graph
          width={W}
          height={H}
          lines={
            <>
              {RIGHT_Y.map((rightY, j) =>
                LEFT_Y.map((leftY, k) => (
                  <line
                    key={`${j}${k}`}
                    className={graph.edge}
                    data-tone={uses(pass, j, k) ? "a" : undefined}
                    x1={LEFT_X}
                    y1={leftY}
                    x2={RIGHT_X}
                    y2={rightY}
                  />
                )),
              )}
              {LEFT_Y.map((y, k) => (
                <circle
                  key={k}
                  className={graph.dot}
                  data-kind="a"
                  data-tone={left(k)}
                  cx={LEFT_X}
                  cy={y}
                  r={RADIUS}
                />
              ))}
              {RIGHT_Y.map((y, j) => (
                <circle
                  key={j}
                  className={graph.dot}
                  data-kind="a"
                  data-tone={right(j)}
                  cx={RIGHT_X}
                  cy={y}
                  r={RADIUS}
                />
              ))}

              <path
                className={styles.bracket}
                d={`M${MATRIX_X - 18} ${MATRIX_Y - 18}h-5v${MATRIX_BOTTOM - MATRIX_Y + 36}h5`}
              />
              <path
                className={styles.bracket}
                d={`M${MATRIX_RIGHT + 18} ${MATRIX_Y - 18}h5v${MATRIX_BOTTOM - MATRIX_Y + 36}h-5`}
              />
              <rect className={styles.band} rx={11} {...band} />
              {RIGHT_Y.map((_, j) =>
                LEFT_Y.map((_, k) => (
                  <circle
                    key={`${j}${k}`}
                    className={graph.dot}
                    data-kind="a"
                    data-tone={uses(pass, j, k) ? "a" : undefined}
                    cx={cellX(k)}
                    cy={cellY(j)}
                    r={ENTRY}
                  />
                )),
              )}
            </>
          }
        />
      </div>

      <Swap current={pass} items={readouts} className="mt-5" />
      <p className="mt-5 text-center text-[0.875rem] text-muted italic">{hint}</p>
    </div>
  );
}
