"use client";

import { useState, type ReactNode } from "react";
import { Graph, placer } from "../../backpropagation/_figures/graph";
import plot from "../../gradient-descent/_figures/figures.module.css";
import styles from "./figures.module.css";
import { LOGITS, NEXT, P, TOKENS, VOCAB, column, probabilities } from "./model";
import { useGlide } from "./motion";
import { Hint, Picks, round, type Tone } from "./parts";

const BAR = 12;

// Every input token's prediction: a panel each, with a bar per vocabulary token.
const W = 420;
const H = 172;
const WORDS = 58;
const HEADS = 14;
const ROWS = VOCAB.map((_, row) => 46 + row * 26);
const PANELS = [84, 198, 312];
const SPAN = 96;
// Where a logit of zero sits in its panel, and the length of a logit of one.
const ZERO = 30;
const UNIT = 22;

const at = placer(W, H);

/**
 * What the model predicts after each input token, as logits and as the
 * probabilities that softmax makes of them. The token that really does come
 * next is marked in every column but the last, where there isn't one yet:
 * that column is the prediction that we run the model for.
 */
export function Predictions({
  views,
  hint,
  group,
}: {
  views: [logits: ReactNode, probabilities: ReactNode];
  hint: ReactNode;
  // What the row of choices is, for assistive technology.
  group: string;
}) {
  const [view, setView] = useState(1);
  // How far along the bars are from logits (0) to probabilities (1).
  const [turn] = useGlide([view]);
  const last = TOKENS.length - 1;

  return (
    <div>
      <Graph
        width={W}
        height={H}
        lines={PANELS.map((left, token) => {
          const zero = round(left + ZERO * (1 - turn));
          return (
            <g key={token}>
              <line
                className={styles.frame}
                x1={zero}
                y1={ROWS[0] - 14}
                x2={zero}
                y2={ROWS[ROWS.length - 1] + 14}
              />
              {VOCAB.map((_, row) => {
                const logit = LOGITS[row][token];
                const end = round(
                  (left + ZERO + logit * UNIT) * (1 - turn) + (left + P[row][token] * SPAN) * turn,
                );
                const tone: Tone | undefined =
                  row !== NEXT[token] ? undefined : token === last ? "self" : "a";
                return (
                  <rect
                    key={row}
                    className={styles.mark}
                    data-tone={tone}
                    data-hollow={end < zero ? "" : undefined}
                    x={Math.min(zero, end)}
                    y={ROWS[row] - BAR / 2}
                    width={round(Math.abs(end - zero))}
                    height={BAR}
                  />
                );
              })}
            </g>
          );
        })}
      >
        {VOCAB.map((token, row) => (
          <span key={row} className={styles.word} data-align="end" style={at(WORDS, ROWS[row])}>
            {token}
          </span>
        ))}
        {TOKENS.map((token, index) => (
          <span
            key={index}
            className={styles.word}
            data-tone={index === last ? "self" : undefined}
            style={at(PANELS[index] + SPAN / 2, HEADS)}
          >
            {token}
          </span>
        ))}
      </Graph>
      <Picks label={group} items={views} chosen={view} onChoose={setView} />
      <Hint>{hint}</Hint>
    </div>
  );
}

// The last token's prediction, at a temperature.
const NARROW = { width: 320, height: 172, first: 60, stride: 50, bar: 26, base: 134, full: 108 };
const LAST_LOGITS = column(LOGITS, TOKENS.length - 1);
const TOP = NEXT[TOKENS.length - 1];
const TEMPERATURE = { min: 0.2, max: 3 };

const narrow = placer(NARROW.width, NARROW.height);

/**
 * The same logits softmaxed at different temperatures: a low one piles the
 * odds onto the top token, and a high one evens them out.
 */
export function Temperature({ names, hint }: { names: { temperature: ReactNode }; hint: ReactNode }) {
  const [temperature, setTemperature] = useState(1);
  const odds = probabilities(LAST_LOGITS, temperature);

  return (
    <div>
      <Graph
        width={NARROW.width}
        height={NARROW.height}
        lines={
          <>
            {odds.map((share, row) => {
              const height = round(share * NARROW.full);
              return (
                <rect
                  key={row}
                  className={styles.mark}
                  data-tone={row === TOP ? "self" : undefined}
                  x={NARROW.first + row * NARROW.stride - NARROW.bar / 2}
                  y={round(NARROW.base - height)}
                  width={NARROW.bar}
                  height={height}
                />
              );
            })}
            <line
              className={plot.axis}
              x1={NARROW.first - 30}
              y1={NARROW.base}
              x2={NARROW.first + (VOCAB.length - 1) * NARROW.stride + 30}
              y2={NARROW.base}
            />
          </>
        }
      >
        {VOCAB.map((token, row) => (
          <span
            key={row}
            className={styles.word}
            data-tone={row === TOP ? "self" : undefined}
            style={narrow(NARROW.first + row * NARROW.stride, NARROW.base + 18)}
          >
            {token}
          </span>
        ))}
      </Graph>
      <div className="mt-2 flex justify-center">
        <label className="flex items-center gap-1">
          <span className="term-b">{names.temperature}</span>
          <input
            type="range"
            className={plot.rate}
            min={TEMPERATURE.min}
            max={TEMPERATURE.max}
            step={0.1}
            value={temperature}
            onChange={(event) => setTemperature(Number(event.target.value))}
            aria-label="The temperature"
            aria-valuetext={`At a temperature of ${temperature.toFixed(1)}, the odds are ${odds
              .map((share, row) => `${VOCAB[row]} ${share.toFixed(2)}`)
              .join(", ")}`}
          />
        </label>
      </div>
      <Hint>{hint}</Hint>
    </div>
  );
}

// Two predictions over a longer vocabulary, sorted from the most likely
// token down: one that the model is sure of, and one that it isn't.
const SURE = [0.8, 0.11, 0.04, 0.02, 0.012, 0.008, 0.005, 0.003, 0.001, 0.001];
const UNSURE = [0.2, 0.17, 0.15, 0.12, 0.1, 0.08, 0.07, 0.05, 0.04, 0.02];
const CASES = [SURE, UNSURE];
const TOP_K = 3;
const TOP_P = 0.9;

/** How many of the top tokens each way of cutting the list keeps. */
function kept(odds: readonly number[], rule: number) {
  if (rule === 0) return odds.length;
  if (rule === 1) return TOP_K;
  let total = 0;
  return odds.findIndex((share) => (total += share) >= TOP_P) + 1;
}

const WIDE = { width: 420, height: 166, lefts: [28, 232], stride: 17, bar: 11, base: 124, full: 108 };

const wide = placer(WIDE.width, WIDE.height);

/**
 * Top-k and top-p on both predictions: the tokens that are kept, rescaled
 * to sum to 1 again, and the ones that are dropped. Top-k keeps as many
 * either way; top-p keeps few where the model is sure, and many where it
 * isn't.
 */
export function Truncation({
  rules,
  captions,
  hint,
  group,
}: {
  rules: readonly ReactNode[];
  captions: [sure: string, unsure: string];
  hint: ReactNode;
  // What the row of choices is, for assistive technology.
  group: string;
}) {
  const [rule, setRule] = useState(0);
  const counts = CASES.map((odds) => kept(odds, rule));
  const heights = useGlide(
    CASES.flatMap((odds, index) => {
      const total = odds.slice(0, counts[index]).reduce((sum, share) => sum + share, 0);
      return odds.map((share, token) => (token < counts[index] ? share / total : share));
    }),
  );

  return (
    <div>
      <Graph
        width={WIDE.width}
        height={WIDE.height}
        lines={CASES.map((odds, index) => (
          <g key={index}>
            {odds.map((_, token) => {
              const height = round(heights[index * odds.length + token] * WIDE.full);
              const dropped = token >= counts[index];
              return (
                <rect
                  key={token}
                  className={styles.mark}
                  data-tone={dropped ? "off" : "self"}
                  data-hollow={dropped ? "" : undefined}
                  x={WIDE.lefts[index] + token * WIDE.stride}
                  y={round(WIDE.base - Math.max(height, 1.5))}
                  width={WIDE.bar}
                  height={Math.max(height, 1.5)}
                />
              );
            })}
            <line
              className={plot.axis}
              x1={WIDE.lefts[index] - 8}
              y1={WIDE.base}
              x2={WIDE.lefts[index] + odds.length * WIDE.stride + 2}
              y2={WIDE.base}
            />
          </g>
        ))}
      >
        {captions.map((caption, index) => (
          <span
            key={index}
            className={plot.words}
            style={wide(WIDE.lefts[index] + (CASES[index].length * WIDE.stride - 6) / 2, WIDE.base + 22)}
          >
            {caption}
          </span>
        ))}
      </Graph>
      <Picks label={group} items={rules} chosen={rule} onChoose={setRule} />
      <Hint>{hint}</Hint>
    </div>
  );
}
