"use client";

import { useState, type ReactNode } from "react";
import { Graph, placer } from "../../backpropagation/_figures/graph";
import styles from "./figures.module.css";
import { SENTENCE, SENTENCE_ATTENTION } from "./model";
import { Hint, Mark } from "./parts";

const W = 400;
const H = 296;

const FIRST = { x: 96, y: 50 };
const STRIDE = { x: 38, y: 32 };
const cx = (column: number) => FIRST.x + column * STRIDE.x;
const cy = (row: number) => FIRST.y + row * STRIDE.y;

const ROWS = 68;
const COLUMNS = 16;
const SIZE = 22;

const [ATTENTION] = SENTENCE_ATTENTION;

const at = placer(W, H);

/**
 * The causal mask on a whole sentence: a row for each token, and in it how
 * much that token attends to every token. Whatever comes after it is struck
 * out, which leaves a staircase.
 */
export function CausalMask({ hint }: { hint: ReactNode }) {
  const [chosen, setChosen] = useState(3);

  return (
    <div>
      <Graph
        width={W}
        height={H}
        lines={SENTENCE.map((_, row) =>
          SENTENCE.map((_, column) => (
            <Mark
              key={`${row} ${column}`}
              x={cx(column)}
              y={cy(row)}
              value={column > row ? -Infinity : ATTENTION[row][column]}
              max={1}
              size={SIZE}
              tone={row === chosen ? "a" : undefined}
            />
          )),
        )}
      >
        {SENTENCE.map((token, column) => (
          <span
            key={column}
            className={styles.word}
            data-small=""
            data-tone={column > chosen ? "off" : "a"}
            style={at(cx(column), COLUMNS)}
          >
            {token}
          </span>
        ))}
        {SENTENCE.map((token, row) => (
          <button
            key={row}
            type="button"
            className={styles.word}
            data-align="end"
            style={at(ROWS, cy(row))}
            aria-pressed={row === chosen}
            onClick={() => setChosen(row)}
          >
            {token}
          </button>
        ))}
      </Graph>
      <Hint>{hint}</Hint>
    </div>
  );
}
