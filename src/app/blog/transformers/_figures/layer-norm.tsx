"use client";

import { useState, type ReactNode } from "react";
import graph from "../../backpropagation/_figures/figures.module.css";
import { Graph, placer } from "../../backpropagation/_figures/graph";
import plot from "../../gradient-descent/_figures/figures.module.css";
import styles from "./figures.module.css";
import { BETA_ATTN, GAMMA_ATTN, TOKENS, X_IN, column, layerNormSteps } from "./model";
import { useGlide } from "./motion";
import { Picks, round } from "./parts";

const W = 420;
const H = 204;

// The height of zero, and of one.
const ZERO = 130;
const UNIT = 24;
const y = (value: number) => round(ZERO - value * UNIT);

const GROUPS = [86, 210, 334];
const BAR = 13;
const STRIDE = 20;
const REACH = 46;

/**
 * Each token's vector at every step: its four components, and then its
 * mean and its spread at that step.
 */
const STEPS = TOKENS.map((_, token) => {
  const x = column(X_IN, token);
  const { mean, spread, centred, scaled, out } = layerNormSteps(x, GAMMA_ATTN, BETA_ATTN);
  return [
    [...x, mean, spread],
    [...centred, 0, spread],
    [...scaled, 0, 1],
    [...out, 0, 1],
  ];
});
const SIZE = STEPS[0][0].length;

const at = placer(W, H);

/**
 * LayerNorm, a step at a time, on the three token vectors: whatever their
 * means and spreads were, they come out with the same ones.
 */
export function LayerNorm({
  steps,
  names,
  group,
}: {
  steps: readonly ReactNode[];
  names: { mean: ReactNode; spread: ReactNode };
  // What the row of choices is, for assistive technology.
  group: string;
}) {
  const [step, setStep] = useState(0);
  const shown = useGlide(STEPS.flatMap((token) => token[step]));
  const last = GROUPS.length - 1;
  const [mean, spread] = [shown[last * SIZE + 4], shown[last * SIZE + 5]];

  return (
    <div>
      <Graph
        width={W}
        height={H}
        lines={
          <>
            {GROUPS.map((x, token) => {
              const [m, s] = [shown[token * SIZE + 4], shown[token * SIZE + 5]];
              return (
                <rect
                  key={token}
                  className={styles.wash}
                  x={x - REACH}
                  y={y(m + s)}
                  width={REACH * 2}
                  height={round(2 * s * UNIT)}
                />
              );
            })}
            <line className={plot.axis} x1={18} y1={ZERO} x2={W - 18} y2={ZERO} />
            {GROUPS.map((x, token) => (
              <g key={token}>
                {[0, 1, 2, 3].map((r) => {
                  const value = shown[token * SIZE + r];
                  return (
                    <rect
                      key={r}
                      className={styles.mark}
                      data-tone="self"
                      x={x + (r - 1.5) * STRIDE - BAR / 2}
                      y={Math.min(y(value), ZERO)}
                      width={BAR}
                      height={round(Math.abs(value) * UNIT)}
                    />
                  );
                })}
                <line
                  className={graph.edge}
                  data-tone="b"
                  x1={x - REACH}
                  y1={y(shown[token * SIZE + 4])}
                  x2={x + REACH}
                  y2={y(shown[token * SIZE + 4])}
                />
              </g>
            ))}
          </>
        }
      >
        {TOKENS.map((token, index) => (
          <span key={index} className={styles.word} style={at(GROUPS[index], H - 12)}>
            {token}
          </span>
        ))}
        <span
          className={graph.label}
          data-tone="b"
          style={at(GROUPS[last] + REACH + 14, y(mean))}
        >
          {names.mean}
        </span>
        <span
          className={graph.label}
          data-tone="a"
          style={at(GROUPS[last] + REACH + 14, y(mean + spread))}
        >
          {names.spread}
        </span>
      </Graph>
      <Picks label={group} items={steps} chosen={step} onChoose={setStep} />
    </div>
  );
}
