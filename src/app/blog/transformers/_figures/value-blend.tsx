"use client";

import { useState, type ReactNode } from "react";
import graph from "../../backpropagation/_figures/figures.module.css";
import { Graph, placer } from "../../backpropagation/_figures/graph";
import styles from "./figures.module.css";
import { HEAD, TOKENS, column } from "./model";
import { useGlide } from "./motion";
import { Picks, arrow, round } from "./parts";

const W = 220;
const H = 204;
const ORIGIN = { x: 84, y: 118 };
const UNIT = 78;

const [{ v, attention }] = HEAD;
const VALUES = TOKENS.map((_, token) => column(v, token));
// For each token, the side of its blend that has room for a name: its right (1) or its left (-1).
const SIDES = [1, -1, 1];

/** A vector's tip on the drawing, or a point `reach` beyond it. */
const point = (x: number, y: number, reach = 0) => {
  const length = Math.hypot(x, y) || 1;
  return [
    round(ORIGIN.x + x * UNIT + (x / length) * reach),
    round(ORIGIN.y - y * UNIT - (y / length) * reach),
  ] as const;
};

const at = placer(W, H);

/**
 * A token's blend of the value vectors: each value, scaled by how much the
 * token attends to its token, laid end to end. Where they finish is the
 * blend.
 */
export function ValueBlend({
  names,
  tokens,
}: {
  names: { blend: ReactNode };
  // What the row of choices is, for assistive technology.
  tokens: string;
}) {
  const [chosen, setChosen] = useState(TOKENS.length - 1);
  const weights = useGlide(attention[chosen]);

  // The weighted values, tip to tail, starting from the origin.
  const steps: (readonly [number, number])[] = [[0, 0]];
  for (const [token, [x, y]] of VALUES.entries()) {
    const [fromX, fromY] = steps[token];
    steps.push([fromX + weights[token] * x, fromY + weights[token] * y]);
  }
  const [blendX, blendY] = steps[steps.length - 1];
  // Its name sits beside its tip, on whichever side of the way it points is
  // clear of the values and of their names.
  const length = Math.hypot(blendX, blendY) || 1;
  const [tipX, tipY] = point(blendX, blendY);
  const side = SIDES[chosen] * 18;
  const name = [
    round(tipX + (blendY / length) * side + (blendX / length) * 2),
    round(tipY + (blendX / length) * side - (blendY / length) * 2),
  ] as const;

  return (
    <div>
      <Graph
        width={W}
        height={H}
        lines={
          <>
            <path
              className={styles.frame}
              d={`M6 ${ORIGIN.y}H${W - 6}M${ORIGIN.x} 6V${H - 6}`}
            />
            {VALUES.map(([x, y], token) => (
              <path
                key={token}
                className={styles.vector}
                data-tone="a"
                d={arrow(ORIGIN.x, ORIGIN.y, ...point(x, y))}
              />
            ))}
            {VALUES.map((_, token) =>
              weights[token] < 0.004 ? null : (
                <line
                  key={token}
                  className={styles.vector}
                  data-tone="a"
                  data-heavy=""
                  x1={point(...steps[token])[0]}
                  y1={point(...steps[token])[1]}
                  x2={point(...steps[token + 1])[0]}
                  y2={point(...steps[token + 1])[1]}
                />
              ),
            )}
            <path
              className={styles.vector}
              data-tone="self"
              d={arrow(ORIGIN.x, ORIGIN.y, tipX, tipY, 6)}
            />
          </>
        }
      >
        {VALUES.map(([x, y], token) => {
          const [labelX, labelY] = point(x, y, 16);
          return (
            <span
              key={token}
              className={styles.word}
              data-small=""
              data-tone="a"
              style={at(labelX, labelY)}
            >
              {TOKENS[token]}
            </span>
          );
        })}
        <span className={graph.label} data-tone="self" style={at(...name)}>
          {names.blend}
        </span>
      </Graph>
      <Picks label={tokens} items={TOKENS} chosen={chosen} onChoose={setChosen} />
    </div>
  );
}
