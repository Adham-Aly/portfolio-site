"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import graph from "../../backpropagation/_figures/figures.module.css";
import { GraphNode, placer } from "../../backpropagation/_figures/graph";
import styles from "./figures.module.css";
import { THETA_MAX, THETA_MIN, averageCost, averageSlope } from "./model";
import { Scrub, curve, position, prefersReducedMotion, round, scale } from "./plot";

const W = 420;
const H = 250;
const START = 24;
const END = 396;
const AXIS = 226;
const STEPS = 200;
const GLIDE = 380;

// The largest rate still lands every possible step inside the drawing.
const RATE_MIN = 0.2;
const RATE_MAX = 3.4;

const x = position(THETA_MIN, THETA_MAX, START, END);
const y = position(0.04, 0.86, 196, 18);
const theta = scale(0, STEPS, THETA_MIN, THETA_MAX);
const stepOf = scale(THETA_MIN, THETA_MAX, 0, STEPS);

const FROM = theta(8);

const at = placer(W, H);
const PATH = curve(THETA_MIN, THETA_MAX, 160, (t) => [x(t), y(averageCost(t))]);

/** The tangent to the curve at θ, drawn at a fixed length. */
function tangent(t: number) {
  const across = x(1) - x(0);
  const down = y(averageSlope(t)) - y(0);
  const reach = 42 / Math.hypot(across, down);
  const [dx, dy] = [across * reach, down * reach];
  const [cx, cy] = [x(t), y(averageCost(t))];
  return { x1: round(cx - dx), y1: round(cy - dy), x2: round(cx + dx), y2: round(cy + dy) };
}

/**
 * Gradient descent on the average cost of the figure before: the slope where
 * we are, the step it leads to, and the steps taken so far.
 */
export function Descent({
  names,
  formula,
  hint,
}: {
  names: { theta: ReactNode; cost: ReactNode; rate: ReactNode };
  formula: ReactNode;
  hint: ReactNode;
}) {
  const [here, setHere] = useState(FROM);
  const [trail, setTrail] = useState<number[]>([]);
  const [rate, setRate] = useState(1.4);
  // Where the point is while it slides to `here`, or null once it's there.
  const [sliding, setSliding] = useState<number | null>(null);
  const frame = useRef(0);
  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  const shown = sliding ?? here;
  const next = here - rate * averageSlope(here);
  const cost = y(averageCost(here));
  const length = round(x(next) - x(here));
  const head = Math.sign(length) * 5;

  function settle() {
    cancelAnimationFrame(frame.current);
    setSliding(null);
  }

  function step() {
    settle();
    setTrail([...trail, here]);
    setHere(next);
    if (prefersReducedMotion()) return;
    const began = performance.now();
    const slide = (now: number) => {
      const progress = Math.min(1, Math.max(0, (now - began) / GLIDE));
      if (progress === 1) return setSliding(null);
      setSliding(here + (next - here) * (1 - (1 - progress) ** 3));
      frame.current = requestAnimationFrame(slide);
    };
    setSliding(here);
    frame.current = requestAnimationFrame(slide);
  }

  function restart(at: number) {
    settle();
    setTrail([]);
    setHere(at);
  }

  return (
    <div>
      {formula}
      <div className="mt-5">
        <Scrub
          width={W}
          height={H}
          start={START}
          end={END}
          axis={AXIS}
          max={STEPS}
          value={Math.round(stepOf(here))}
          onChange={(value) => restart(theta(value))}
          label="The parameter θ, where the descent starts"
          valueText={`The average cost is ${averageCost(here).toFixed(2)}, and its slope is ${averageSlope(here).toFixed(2)}`}
          lines={
            <>
              <line className={styles.axis} x1={START} y1={AXIS} x2={END} y2={AXIS} />
              <line
                className={styles.guide}
                x1={x(shown)}
                y1={AXIS}
                x2={x(shown)}
                y2={y(averageCost(shown))}
              />
              <path className={styles.curve} d={PATH} />
              {trail.map((t, i) => (
                <circle
                  key={i}
                  className={styles.dot}
                  data-ring=""
                  cx={x(t)}
                  cy={y(averageCost(t))}
                  r={3.6}
                />
              ))}
              {sliding === null ? (
                <>
                  <line className={styles.slope} {...tangent(here)} />
                  {/* Any shorter, and the step stays under the point. */}
                  {Math.abs(length) > 12 ? (
                    <path
                      className={styles.step}
                      d={`M${x(here)} ${cost}h${length}m${-head} -5l${head} 5l${-head} 5`}
                    />
                  ) : null}
                </>
              ) : null}
              <circle className={styles.dot} cx={x(shown)} cy={y(averageCost(shown))} r={6} />
            </>
          }
          handle={
            <GraphNode style={at(x(shown), AXIS)} tone="self">
              {names.theta}
            </GraphNode>
          }
        >
          <span className={graph.label} data-tone="self" style={at(END + 14, y(averageCost(THETA_MAX)))}>
            {names.cost}
          </span>
        </Scrub>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-center gap-x-9 gap-y-1">
        <label className="flex items-center gap-1">
          <span className="term-b">{names.rate}</span>
          <input
            type="range"
            className={styles.rate}
            min={RATE_MIN}
            max={RATE_MAX}
            step={0.1}
            value={rate}
            onChange={(event) => setRate(Number(event.target.value))}
            aria-label="The learning rate, η"
          />
        </label>
        <div className="flex gap-7">
          <button type="button" className="control" onClick={step}>
            Step
          </button>
          <button
            type="button"
            className="control"
            disabled={trail.length === 0}
            onClick={() => restart(trail[0])}
          >
            Start over
          </button>
        </div>
      </div>
      <p className="mt-3 text-center text-[0.875rem] text-muted italic">{hint}</p>
    </div>
  );
}
