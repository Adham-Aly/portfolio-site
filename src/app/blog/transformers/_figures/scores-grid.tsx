"use client";

import { useState, type CSSProperties, type ReactNode } from "react";
import { Graph, Swap, placer } from "../../backpropagation/_figures/graph";
import styles from "./figures.module.css";
import { HEAD, TOKENS, column } from "./model";
import { Hint, Mark, arrow, largest, round, type Tone } from "./parts";

const W = 300;
const H = 250;

const STRIDE = 60;
const COLUMNS = [136, 196, 256];
const ROWS = [104, 164, 224];
const SIZE = 34;

// Each token's key heads its column, and its query its row, drawn as the
// arrows that they are.
const KEY = { word: 12, arrow: 46 };
const QUERY = { word: 28, arrow: 76 };
const RULE = { x: 106, y: 74 };
const UNIT = 13;

const [{ q, k, scores }] = HEAD;
const MAX = largest(scores);

const at = placer(W, H);

/** A small arrow for a vector, centred where it is drawn. */
function Vector({ x, y, vector, tone }: { x: number; y: number; vector: number[]; tone?: Tone }) {
  const [dx, dy] = [(vector[0] * UNIT) / 2, (-vector[1] * UNIT) / 2];
  return (
    <path
      className={styles.vector}
      data-tone={tone}
      d={arrow(round(x - dx), round(y - dy), round(x + dx), round(y + dy), 4)}
    />
  );
}

/**
 * The scores matrix: a row for each token's query, a column for each
 * token's key, and where they meet, their dot product.
 */
export function ScoresGrid({
  readouts,
  hint,
}: {
  // The formula of each score, under "row column".
  readouts: Record<string, ReactNode>;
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
            <path
              className={styles.frame}
              d={`M${RULE.x} ${RULE.y}H${W - 14}M${RULE.x} ${RULE.y}V${H - 4}`}
            />
            {TOKENS.map((_, token) => (
              <g key={token}>
                <Vector
                  x={COLUMNS[token]}
                  y={KEY.arrow}
                  vector={column(k, token)}
                  tone={token === col ? "b" : undefined}
                />
                <Vector
                  x={QUERY.arrow}
                  y={ROWS[token]}
                  vector={column(q, token)}
                  tone={token === row ? "a" : undefined}
                />
              </g>
            ))}
            {scores.map((entries, t) =>
              entries.map((score, j) => (
                <Mark
                  key={`${t} ${j}`}
                  x={COLUMNS[j]}
                  y={ROWS[t]}
                  value={score}
                  max={MAX}
                  size={SIZE}
                  tone={t === row && j === col ? "self" : undefined}
                />
              )),
            )}
          </>
        }
      >
        {TOKENS.map((token, index) => (
          <span key={index}>
            <span
              className={styles.word}
              data-tone={index === col ? "b" : undefined}
              style={at(COLUMNS[index], KEY.word)}
            >
              {token}
            </span>
            <span
              className={styles.word}
              data-tone={index === row ? "a" : undefined}
              style={at(QUERY.word, ROWS[index])}
            >
              {token}
            </span>
          </span>
        ))}
        {TOKENS.map((query, t) =>
          TOKENS.map((key, j) => (
            <button
              key={`${t} ${j}`}
              type="button"
              className={styles.hit}
              style={{ ...at(COLUMNS[j], ROWS[t]), "--size": STRIDE - 8 } as CSSProperties}
              aria-label={`The score of the query of “${query}” with the key of “${key}”`}
              aria-pressed={t === row && j === col}
              onClick={() => setChosen([t, j])}
            />
          )),
        )}
      </Graph>
      <Swap current={`${row} ${col}`} items={readouts} className="mt-4" />
      <Hint>{hint}</Hint>
    </div>
  );
}
