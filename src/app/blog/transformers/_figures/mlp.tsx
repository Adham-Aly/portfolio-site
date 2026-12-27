"use client";

import { useState, type ReactNode } from "react";
import graph from "../../backpropagation/_figures/figures.module.css";
import { Graph, placer } from "../../backpropagation/_figures/graph";
import styles from "./figures.module.css";
import { D_MLP, D_MODEL, H as HIDDEN_VALUES, TOKENS, column } from "./model";
import { Picks, round } from "./parts";

const W = 340;
const H = 240;

const INPUT = 60;
const HIDDEN = 170;
const OUTPUT = 280;
const MIDDLE = 110;

/** The heights of a layer's neurons, centred on the middle of the drawing. */
const spread = (count: number, stride: number) =>
  Array.from({ length: count }, (_, i) => MIDDLE + (i - (count - 1) / 2) * stride);

const OUTER = spread(D_MODEL, 30);
const INNER = spread(D_MLP, 26);
const LARGEST = Math.max(...HIDDEN_VALUES.flat());

const at = placer(W, H);

/**
 * The MLP on one token vector: up to the hidden layer, where ReLU leaves
 * some of the neurons at zero, and back down to a vector of the same size
 * as the one that went in.
 */
export function Mlp({
  names,
  tokens,
}: {
  names: { input: ReactNode; hidden: ReactNode; output: ReactNode };
  // What the row of choices is, for assistive technology.
  tokens: string;
}) {
  const [chosen, setChosen] = useState(TOKENS.length - 1);
  const hidden = column(HIDDEN_VALUES, chosen);

  return (
    <div>
      <Graph
        width={W}
        height={H}
        lines={
          <>
            {INNER.map((y, unit) => (
              <g key={unit}>
                {OUTER.map((outer, r) => (
                  <line key={r} className={styles.wire} x1={INPUT} y1={outer} x2={HIDDEN} y2={y} />
                ))}
                {OUTER.map((outer, r) => (
                  <line
                    key={r}
                    className={styles.wire}
                    data-off={hidden[unit] === 0 ? "" : undefined}
                    x1={HIDDEN}
                    y1={y}
                    x2={OUTPUT}
                    y2={outer}
                  />
                ))}
              </g>
            ))}
            {OUTER.map((y) => (
              <g key={y}>
                <circle className={styles.mark} data-tone="a" cx={INPUT} cy={y} r={5.5} />
                <circle className={styles.mark} data-tone="self" cx={OUTPUT} cy={y} r={5.5} />
              </g>
            ))}
            {INNER.map((y, unit) => (
              <circle
                key={unit}
                className={styles.mark}
                data-hollow={hidden[unit] === 0 ? "" : undefined}
                cx={HIDDEN}
                cy={y}
                r={hidden[unit] === 0 ? 4 : round(4 + 5 * Math.sqrt(hidden[unit] / LARGEST))}
              />
            ))}
          </>
        }
      >
        <span className={graph.label} data-tone="a" style={at(INPUT, H - 10)}>
          {names.input}
        </span>
        <span className={graph.label} style={at(HIDDEN, H - 10)}>
          {names.hidden}
        </span>
        <span className={graph.label} data-tone="self" style={at(OUTPUT, H - 10)}>
          {names.output}
        </span>
      </Graph>
      <Picks label={tokens} items={TOKENS} chosen={chosen} onChoose={setChosen} />
    </div>
  );
}
