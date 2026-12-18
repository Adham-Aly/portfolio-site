"use client";

import { useEffect, useState, type ReactNode } from "react";
import graph from "../../backpropagation/_figures/figures.module.css";
import { Swap, placer, Graph } from "../../backpropagation/_figures/graph";
import styles from "./figures.module.css";
import { BOWL, PLANE_SIZE, descendPlane, type Vector } from "./model";
import { prefersReducedMotion, round } from "./plot";

const W = 420;
const H = 300;
const EPOCHS = 8;
// How long each example takes, the same for all three approaches.
const BEAT = 170;

export type Approach = "full" | "mini" | "stochastic";

const BATCH: Record<Approach, number> = { full: PLANE_SIZE, mini: 3, stochastic: 1 };

// Every run in full: changing approach or epoch only changes how much is shown.
const PATHS = Object.fromEntries(
  Object.entries(BATCH).map(([approach, batch]) => [approach, descendPlane(batch, EPOCHS)]),
) as Record<Approach, Vector[]>;

// The same scale both ways, so that "downhill" is at right angles to the
// contours on the page just as it is in the mathematics.
const UNIT = 100;
const CENTER: Vector = [292, 172];
const place = ([a, b]: Vector): Vector => [
  round(CENTER[0] + (a - BOWL.center[0]) * UNIT),
  round(CENTER[1] - (b - BOWL.center[1]) * UNIT),
];
const LEVELS = [0.14, 0.4, 0.66, 0.92, 1.18, 1.44, 1.7, 1.96, 2.22, 2.48, 2.74];

const LEFT = 20;
const FLOOR = 252;
const ROW = 286;
const SPACING = 17;
const GAP = 15;
const EXAMPLES = Array.from({ length: PLANE_SIZE }, (_, i) => i);

/** Where each example sits in its row, with a gap after every batch. */
function layout(batch: number) {
  const place = (i: number) => i * SPACING + Math.floor(i / batch) * GAP;
  const left = (W - place(PLANE_SIZE - 1) - SPACING / 2) / 2;
  return (i: number) => left + place(i);
}

const at = placer(W, H);

/**
 * The three approaches on the same cost, from the same start, at the same
 * learning rate. All that differs is how many examples go by before a step.
 */
export function Approaches({
  names,
  formulas,
  axes,
  hint,
}: {
  names: Record<Approach, string>;
  formulas: Record<Approach, ReactNode>;
  axes: [ReactNode, ReactNode];
  hint: ReactNode;
}) {
  // `seen` counts the examples used so far, over all epochs; the run moves on
  // by itself until it reaches `until`, the end of an epoch.
  const [{ approach, seen, until }, setRun] = useState({
    approach: "full" as Approach,
    seen: PLANE_SIZE,
    until: PLANE_SIZE,
  });

  useEffect(() => {
    if (seen >= until) return;
    const timer = setTimeout(
      () => setRun((run) => (run.seen < run.until ? { ...run, seen: run.seen + 1 } : run)),
      BEAT,
    );
    return () => clearTimeout(timer);
  }, [seen, until]);

  /** Runs one more epoch after `done` examples, or starts over after the last. */
  function run(next: Approach, done: number) {
    if (done >= PLANE_SIZE * EPOCHS) done = 0;
    const target = done + PLANE_SIZE;
    setRun({ approach: next, seen: prefersReducedMotion() ? target : done, until: target });
  }

  const batch = BATCH[approach];
  const path = PATHS[approach];
  const steps = Math.floor(seen / batch);
  const moving = seen < until;
  const last = until === PLANE_SIZE * EPOCHS;

  // The epoch in progress, and how many of its examples have been used.
  const epoch = Math.ceil(until / PLANE_SIZE) - 1;
  const used = seen - epoch * PLANE_SIZE;
  const before = (epoch * PLANE_SIZE) / batch;

  const exampleX = layout(batch);
  const stateOf = (i: number) => {
    if (i >= used) return undefined;
    // The batch being gathered, or the one the last step was taken on.
    const current = Math.floor((used - 1) / batch);
    return Math.floor(i / batch) === current ? "batch" : "used";
  };
  const here = place(path[steps]);

  return (
    <div>
      <div
        role="group"
        aria-label="Approach"
        className="flex flex-wrap items-baseline justify-center gap-x-6 gap-y-3"
      >
        {(Object.keys(names) as Approach[]).map((key) => (
          <button
            key={key}
            type="button"
            className={graph.pick}
            aria-pressed={key === approach}
            onClick={() => run(key, 0)}
          >
            {names[key]}
          </button>
        ))}
      </div>

      <Swap current={approach} items={formulas} className="mt-5" />

      <div className="mt-4">
        <Graph
          width={W}
          height={H}
          lines={
            <>
              <defs>
                <radialGradient id="gd-fade" gradientUnits="userSpaceOnUse" cx={200} cy={130} r={260}>
                  <stop offset="0.45" stopColor="#fff" />
                  <stop offset="1" stopColor="#fff" stopOpacity="0" />
                </radialGradient>
                <mask id="gd-mask" maskUnits="userSpaceOnUse" x={0} y={0} width={W} height={FLOOR}>
                  <rect width={W} height={FLOOR} fill="url(#gd-fade)" />
                </mask>
              </defs>
              <g mask="url(#gd-mask)">
                {LEVELS.map((level) => (
                  <ellipse
                    key={level}
                    className={styles.contour}
                    rx={round((BOWL.axes[0] * level * UNIT) / 2)}
                    ry={round((BOWL.axes[1] * level * UNIT) / 2)}
                    transform={`translate(${CENTER.join(" ")}) rotate(${round(-BOWL.angle)})`}
                  />
                ))}
              </g>

              <path className={styles.axis} d={`M${LEFT} 14V${FLOOR}H400`} />

              {path.slice(1, steps + 1).map((point, i) => {
                const [x1, y1] = place(path[i]);
                const [x2, y2] = place(point);
                return (
                  <line
                    key={`${approach}${i}`}
                    className={`${styles.path} ${moving && i === steps - 1 ? styles.draw : ""}`}
                    data-old={i < before ? "" : undefined}
                    pathLength={1}
                    {...{ x1, y1, x2, y2 }}
                  />
                );
              })}
              {path.slice(0, steps).map((point, i) => {
                const [cx, cy] = place(point);
                return (
                  <circle
                    key={i}
                    className={styles.dot}
                    data-small=""
                    data-old={i < before ? "" : undefined}
                    cx={cx}
                    cy={cy}
                    r={2.8}
                  />
                );
              })}
              <circle className={styles.dot} cx={here[0]} cy={here[1]} r={6} />

              {EXAMPLES.map((i) => (
                <circle
                  key={i}
                  className={styles.example}
                  data-state={stateOf(i)}
                  cx={exampleX(i)}
                  cy={ROW}
                  r={4.6}
                />
              ))}
              {EXAMPLES.filter((i) => (i + 1) % batch === 0).map((i) => (
                <line
                  key={i}
                  className={styles.update}
                  data-taken={i < used ? "" : undefined}
                  x1={exampleX(i) + 14}
                  y1={ROW - 8}
                  x2={exampleX(i) + 14}
                  y2={ROW + 8}
                />
              ))}
            </>
          }
        >
          <span className={graph.label} style={at(411, FLOOR)}>
            {axes[0]}
          </span>
          <span className={graph.label} style={at(LEFT, 4)}>
            {axes[1]}
          </span>
        </Graph>
      </div>

      <p className="mt-5 text-center">
        <button
          type="button"
          className="control"
          onClick={() => run(approach, until)}
        >
          {last ? "Start over" : "Next epoch"}
        </button>
      </p>
      <p className="mt-5 text-center text-[0.875rem] text-muted italic">{hint}</p>
      <p aria-live="polite" className="sr-only">
        {moving
          ? ""
          : `${names[approach]}: ${until / PLANE_SIZE} ${until === PLANE_SIZE ? "epoch" : "epochs"}, ${steps} ${steps === 1 ? "step" : "steps"}.`}
      </p>
    </div>
  );
}
