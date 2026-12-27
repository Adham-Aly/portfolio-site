"use client";

import { useState, type ReactNode } from "react";
import graph from "../../backpropagation/_figures/figures.module.css";
import { Graph, placer } from "../../backpropagation/_figures/graph";
import styles from "./figures.module.css";
import { IDS, TOKENS, VOCAB } from "./model";
import { Hint, arrow } from "./parts";

const W = 400;
const H = 162;

// The vocabulary list, as a table of two columns.
const LIST = { left: 34, right: 150, id: 62, token: 116, head: 14, first: 46, rise: 24 };
const rowY = (row: number) => LIST.first + row * LIST.rise;

// The input text, and the ID that each of its tokens becomes.
const TEXT = [246, 304, 362];
const TOKEN = 58;
const ID = 122;

const at = placer(W, H);

/**
 * The example's vocabulary list, and the input text encoded with it: each
 * token is looked up in the list, and becomes the ID that it has there.
 */
export function Tokenizer({ headings, hint }: { headings: [string, string]; hint: ReactNode }) {
  const [chosen, setChosen] = useState(0);
  const found = IDS[chosen] - 1;

  return (
    <div>
      <Graph
        width={W}
        height={H}
        lines={
          <>
            <line
              className={styles.bracket}
              x1={LIST.left}
              y1={LIST.head + 14}
              x2={LIST.right}
              y2={LIST.head + 14}
            />
            {VOCAB.slice(1).map((_, row) => (
              <line
                key={row}
                className={styles.frame}
                x1={LIST.left}
                y1={rowY(row) + LIST.rise / 2}
                x2={LIST.right}
                y2={rowY(row) + LIST.rise / 2}
              />
            ))}
            {TEXT.map((x, index) => (
              <path
                key={index}
                className={graph.edge}
                data-tone={index === chosen ? "self" : undefined}
                d={arrow(x, TOKEN + 17, x, ID - 15)}
              />
            ))}
          </>
        }
      >
        <span className={styles.heading} style={at(LIST.id, LIST.head)}>
          {headings[0]}
        </span>
        <span className={styles.heading} style={at(LIST.token, LIST.head)}>
          {headings[1]}
        </span>
        {VOCAB.map((token, row) => (
          <span key={row}>
            <span
              className={styles.word}
              data-tone={row === found ? "a" : undefined}
              style={at(LIST.id, rowY(row))}
            >
              {row + 1}
            </span>
            <span
              className={styles.word}
              data-tone={row === found ? "a" : undefined}
              style={at(LIST.token, rowY(row))}
            >
              {token}
            </span>
          </span>
        ))}

        {TOKENS.map((token, index) => (
          <button
            key={index}
            type="button"
            className={styles.word}
            style={at(TEXT[index], TOKEN)}
            aria-pressed={index === chosen}
            onClick={() => setChosen(index)}
          >
            {token}
          </button>
        ))}
        {IDS.map((id, index) => (
          <span
            key={index}
            className={styles.word}
            data-tone={index === chosen ? "self" : undefined}
            style={at(TEXT[index], ID)}
          >
            {id}
          </span>
        ))}
      </Graph>
      <Hint>{hint}</Hint>
    </div>
  );
}
