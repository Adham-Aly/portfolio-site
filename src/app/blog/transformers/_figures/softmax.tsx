"use client";

import { useState, type ReactNode } from "react";
import graph from "../../backpropagation/_figures/figures.module.css";
import { Graph, placer } from "../../backpropagation/_figures/graph";
import plot from "../../gradient-descent/_figures/figures.module.css";
import styles from "./figures.module.css";
import { D_HEAD, HEAD, TOKENS, probabilities } from "./model";
import { useGlide } from "./motion";
import { Cells, Hint, Picks, round } from "./parts";

const [{ scores, scaled, attention }] = HEAD;

// One row of scores becoming one row of weights.
const W = 420;
const H = 156;
const ROWS = [44, 78, 112];
const BAR = 12;
const WORDS = 56;
const ZERO = 150;
const UNIT = 20;
const WEIGHTS = { from: 252, to: 392 };

// The last token's scores, before they are divided by anything.
const RAW = scores[TOKENS.length - 1];
const DIVISOR = { min: 0.5, max: 4, start: Math.round(Math.sqrt(D_HEAD) * 10) / 10 };

const at = placer(W, H);

/**
 * Softmax on one token's scores: they become positive weights that fill the
 * stretch from 0 to 1 between them. The larger the scores are (the less
 * they are divided by), the more of it the highest score takes.
 */
export function Softmax({
  names,
  hint,
}: {
  names: { scores: ReactNode; weights: ReactNode; divisor: ReactNode };
  hint: ReactNode;
}) {
  const [divisor, setDivisor] = useState(DIVISOR.start);
  const divided = RAW.map((score) => score / divisor);
  const weights = probabilities(divided);
  const span = WEIGHTS.to - WEIGHTS.from;

  return (
    <div>
      <Graph
        width={W}
        height={H}
        lines={
          <>
            <path
              className={styles.frame}
              d={`M${ZERO} 26V${H - 26}M${WEIGHTS.from} 26V${H - 26}M${WEIGHTS.to} 26V${H - 26}`}
            />
            {TOKENS.map((_, token) => {
              const length = round(Math.abs(divided[token]) * UNIT);
              const before = weights.slice(0, token).reduce((sum, weight) => sum + weight, 0);
              return (
                <g key={token}>
                  <rect
                    className={styles.mark}
                    data-tone="a"
                    data-hollow={divided[token] < 0 ? "" : undefined}
                    x={divided[token] < 0 ? ZERO - length : ZERO}
                    y={ROWS[token] - BAR / 2}
                    width={length}
                    height={BAR}
                  />
                  <rect
                    className={styles.mark}
                    data-tone="self"
                    x={round(WEIGHTS.from + before * span)}
                    y={ROWS[token] - BAR / 2}
                    width={round(weights[token] * span)}
                    height={BAR}
                  />
                </g>
              );
            })}
          </>
        }
      >
        <span className={graph.label} data-tone="a" style={at(ZERO, 10)}>
          {names.scores}
        </span>
        <span className={graph.label} data-tone="self" style={at((WEIGHTS.from + WEIGHTS.to) / 2, 10)}>
          {names.weights}
        </span>
        {TOKENS.map((token, index) => (
          <span
            key={index}
            className={styles.word}
            data-align="end"
            style={at(WORDS, ROWS[index])}
          >
            {token}
          </span>
        ))}
        <span className={styles.word} data-small="" style={at(WEIGHTS.from, H - 12)}>
          0
        </span>
        <span className={styles.word} data-small="" style={at(WEIGHTS.to, H - 12)}>
          1
        </span>
      </Graph>
      <div className="mt-2 flex justify-center">
        <label className="flex items-center gap-1">
          <span className="term-b">{names.divisor}</span>
          <input
            type="range"
            className={plot.rate}
            min={DIVISOR.min}
            max={DIVISOR.max}
            step={0.1}
            value={divisor}
            onChange={(event) => setDivisor(Number(event.target.value))}
            aria-label="What the scores are divided by"
            aria-valuetext={`Divided by ${divisor.toFixed(1)}, the weights are ${weights
              .map((weight, index) => `${TOKENS[index]} ${weight.toFixed(2)}`)
              .join(", ")}`}
          />
        </label>
      </div>
      <Hint>{hint}</Hint>
    </div>
  );
}

// A whole scores matrix becoming an attention matrix, in a grid.
const GRID = { x: 78, y: 32, pitch: 44, width: 248, height: 176 };
const LARGEST = Math.max(...scores.flat().map(Math.abs));

/** The scores at each step: as computed, divided, masked, and softmaxed. */
const STAGES = [scores, scaled, scaled, attention].map((matrix) => matrix.flat());

const within = placer(GRID.width, GRID.height);

/**
 * From a head's scores to its attention matrix, a step at a time: divide,
 * mask whatever comes after each token, and softmax along each row.
 */
export function ScoresToAttention({
  steps,
  names,
  group,
}: {
  steps: readonly ReactNode[];
  names: { scores: ReactNode; attention: ReactNode };
  // What the row of choices is, for assistive technology.
  group: string;
}) {
  const [step, setStep] = useState(0);
  const shown = useGlide(STAGES[step]);
  const size = TOKENS.length;
  const values = TOKENS.map((_, row) =>
    TOKENS.map((_, column) =>
      // Once masked, an entry is minus infinity, and softmax leaves it at 0.
      column > row && step >= 2 ? (step === 2 ? -Infinity : 0) : shown[row * size + column],
    ),
  );
  const middle = GRID.y + (size * GRID.pitch) / 2;

  return (
    <div>
      <Graph
        width={GRID.width}
        height={GRID.height}
        lines={<Cells x={GRID.x} y={GRID.y} values={values} max={LARGEST} pitch={GRID.pitch} tone={() => "self"} />}
      >
        {TOKENS.map((token, index) => (
          <span key={index}>
            <span
              className={styles.word}
              data-small=""
              style={within(GRID.x + (index + 0.5) * GRID.pitch, 14)}
            >
              {token}
            </span>
            <span
              className={styles.word}
              data-small=""
              data-align="end"
              style={within(GRID.x - 14, GRID.y + (index + 0.5) * GRID.pitch)}
            >
              {token}
            </span>
          </span>
        ))}
        <span
          className={graph.label}
          data-tone="self"
          style={within(GRID.x + size * GRID.pitch + 24, middle)}
        >
          {step === STAGES.length - 1 ? names.attention : names.scores}
        </span>
      </Graph>
      <Picks label={group} items={steps} chosen={step} onChoose={setStep} />
    </div>
  );
}
