"use client";

import { useRef, useState, type PointerEvent, type ReactNode } from "react";
import graph from "../../backpropagation/_figures/figures.module.css";
import { Graph, placer } from "../../backpropagation/_figures/graph";
import styles from "./figures.module.css";
import { HEAD, TOKENS, column } from "./model";
import { Hint, arrow, round } from "./parts";

// The plane that one head's queries and keys live in.
const W = 224;
const H = 200;
const ORIGIN = { x: 94, y: 107 };
const UNIT = 86;

// The scores, beside it.
const SCORES = { width: 176, height: 132, zero: 104, unit: 52, rows: [38, 72, 106], bar: 12 };

const [{ q, k }] = HEAD;
const KEYS = TOKENS.map((_, token) => column(k, token));
// The query starts out pointing the way the last token's does. It is drawn
// shorter than the keys, so that its tip never runs into their names.
const [QX, QY] = column(q, TOKENS.length - 1);
const LENGTH = 0.72;
const STEP = 5;
const START = Math.round((Math.atan2(QY, QX) * 180) / Math.PI / STEP) * STEP;

const point = (x: number, y: number, reach = 0) => {
  const length = Math.hypot(x, y);
  return [
    round(ORIGIN.x + x * UNIT + (x / length) * reach),
    round(ORIGIN.y - y * UNIT - (y / length) * reach),
  ] as const;
};

const at = placer(W, H);
const beside = placer(SCORES.width, SCORES.height);

/**
 * A query among three keys, and its dot product with each of them: the more
 * a key points the way the query does, the higher its score.
 */
export function Alignment({
  names,
  hint,
}: {
  names: { query: ReactNode; score: ReactNode };
  hint: ReactNode;
}) {
  const [degrees, setDegrees] = useState(START);
  const plane = useRef<HTMLDivElement>(null);

  const angle = (degrees * Math.PI) / 180;
  const query = [LENGTH * Math.cos(angle), LENGTH * Math.sin(angle)];
  const scores = KEYS.map(([x, y]) => query[0] * x + query[1] * y);
  const [tipX, tipY] = point(query[0], query[1]);
  // Its name sits beside its tip, clear of whichever key it lies along.
  const name = [
    round(tipX + Math.sin(angle) * 16),
    round(tipY + Math.cos(angle) * 16),
  ] as const;

  function follow(event: PointerEvent<HTMLSpanElement>) {
    if (!event.currentTarget.hasPointerCapture(event.pointerId) || !plane.current) return;
    const box = plane.current.getBoundingClientRect();
    const x = ((event.clientX - box.left) / box.width) * W - ORIGIN.x;
    const y = ORIGIN.y - ((event.clientY - box.top) / box.height) * H;
    if (Math.hypot(x, y) < 6) return;
    setDegrees((Math.round((Math.atan2(y, x) * 180) / Math.PI) + 360) % 360);
  }

  return (
    <div>
      <div className="flex flex-col items-center gap-4 sm:flex-row sm:justify-center sm:gap-10">
        <div ref={plane} className={`${styles.dial} w-full max-w-[14rem]`}>
          <Graph
            width={W}
            height={H}
            lines={
              <>
                <path
                  className={styles.frame}
                  d={`M6 ${ORIGIN.y}H${W - 6}M${ORIGIN.x} 6V${H - 6}`}
                />
                {KEYS.map(([x, y], token) => (
                  <path
                    key={token}
                    className={styles.vector}
                    data-tone="a"
                    d={arrow(ORIGIN.x, ORIGIN.y, ...point(x, y))}
                  />
                ))}
                <line
                  className={styles.vector}
                  data-tone="self"
                  x1={ORIGIN.x}
                  y1={ORIGIN.y}
                  x2={tipX}
                  y2={tipY}
                />
              </>
            }
          >
            {KEYS.map(([x, y], token) => {
              const [labelX, labelY] = point(x, y, 15);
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
            <input
              type="range"
              min={0}
              max={359}
              step={STEP}
              value={degrees}
              onChange={(event) => setDegrees(Number(event.target.value) % 360)}
              aria-label="The direction of the query"
              aria-valuetext={TOKENS.map(
                (token, index) => `${token} ${scores[index].toFixed(1)}`,
              ).join(", ")}
              style={at(tipX, tipY)}
            />
            <span
              className={styles.grip}
              style={at(tipX, tipY)}
              onPointerDown={(event) => {
                if (event.button !== 0) return;
                event.currentTarget.setPointerCapture(event.pointerId);
              }}
              onPointerMove={follow}
            />
            <span className={graph.label} data-tone="self" style={at(...name)}>
              {names.query}
            </span>
          </Graph>
        </div>

        <div className="w-full max-w-[11rem]">
          <Graph
            width={SCORES.width}
            height={SCORES.height}
            lines={
              <>
                <line
                  className={styles.frame}
                  x1={SCORES.zero}
                  y1={20}
                  x2={SCORES.zero}
                  y2={SCORES.height - 8}
                />
                {scores.map((score, token) => {
                  const length = round(Math.abs(score) * SCORES.unit);
                  return (
                    <rect
                      key={token}
                      className={styles.mark}
                      data-tone="self"
                      data-hollow={score < 0 ? "" : undefined}
                      x={score < 0 ? SCORES.zero - length : SCORES.zero}
                      y={SCORES.rows[token] - SCORES.bar / 2}
                      width={length}
                      height={SCORES.bar}
                    />
                  );
                })}
              </>
            }
          >
            <span className={graph.label} style={beside(SCORES.zero, 8)}>
              {names.score}
            </span>
            {TOKENS.map((token, index) => (
              <span
                key={index}
                className={styles.word}
                data-small=""
                data-tone="a"
                data-align="end"
                style={beside(40, SCORES.rows[index])}
              >
                {token}
              </span>
            ))}
          </Graph>
        </div>
      </div>
      <Hint>{hint}</Hint>
    </div>
  );
}
