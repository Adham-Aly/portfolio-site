"use client";

import { Fragment, useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Graph } from "../../backpropagation/_figures/graph";
import gd from "../../gradient-descent/_figures/figures.module.css";
import { prefersReducedMotion, round } from "../../gradient-descent/_figures/plot";
import styles from "./figures.module.css";
import { BATCH, BATCHES_PER_EPOCH, SIZE, contours, descend, type Batch, type Vector } from "./model";

const EPOCHS = 2;
const BATCHES = descend(EPOCHS);
const LAST = BATCHES.length - 1;

// How long each example takes to be added in, and the step to be taken.
const BEAT = 320;
const GLIDE = 420;

const sum = (vectors: Vector[]): Vector => [
  vectors.reduce((total, [a]) => total + a, 0),
  vectors.reduce((total, [, b]) => total + b, 0),
];
const plus = ([a, b]: Vector, [c, d]: Vector): Vector => [a + c, b + d];

/** Each batch's examples' gradients, added up head to tail from where it starts. */
const chain = ({ from, pieces }: Batch) =>
  pieces.reduce<Vector[]>((tips, piece) => [...tips, plus(tips.at(-1)!, piece)], [from]);

// Heights of the contours, as fractions of the start's: evenly spaced radii.
const LEVELS = [0.04, 0.16, 0.36, 0.64, 1, 1.44, 1.96];
const LINES = contours(LEVELS);

// The parameter plane, at one scale in both directions, framed around
// everything the figure draws (every batch's arrows and steps) and the
// innermost contour, so that the bowl's lowest point is in the picture.
const W = 420;
const H = 240;
const MARGIN = 22;
const FRAMED = [...BATCHES.flatMap((batch) => [...chain(batch), batch.to]), ...LINES[0]];
const [LEFT, RIGHT] = [Math.min(...FRAMED.map(([a]) => a)), Math.max(...FRAMED.map(([a]) => a))];
const [BOTTOM, TOP] = [Math.min(...FRAMED.map(([, b]) => b)), Math.max(...FRAMED.map(([, b]) => b))];
const SCALE = Math.min((W - 2 * MARGIN) / (RIGHT - LEFT), (H - 2 * MARGIN) / (TOP - BOTTOM));
const at = ([a, b]: Vector): Vector => [
  round(W / 2 + (a - (LEFT + RIGHT) / 2) * SCALE),
  round(H / 2 - (b - (BOTTOM + TOP) / 2) * SCALE),
];

const CONTOURS = LINES.map((points) => `M${points.map((point) => at(point).join(" ")).join("L")}Z`);

// How far in from the plane's edges the contours fade out.
const FADE = 26;

// The row of examples under the plane, a gap after every batch.
const ROW_H = 24;
const SPACING = 17;
const GAP = 15;
const place = (i: number) => i * SPACING + Math.floor(i / BATCH) * GAP;
const ROW_LEFT = (W - place(SIZE - 1)) / 2;
const exampleX = (i: number) => ROW_LEFT + place(i);
const EXAMPLES = Array.from({ length: SIZE }, (_, i) => i);

/** An arrow on the drawing, from one point of the plane to another. */
function arrow(from: Vector, to: Vector, head: number) {
  const [x1, y1] = at(from);
  const [x2, y2] = at(to);
  const length = Math.hypot(x2 - x1, y2 - y1);
  if (length < 0.5) return "";
  const [ux, uy] = [(x2 - x1) / length, (y2 - y1) / length];
  const h = Math.min(head, length * 0.45);
  const wing = (side: 1 | -1) =>
    `${round(x2 - ux * h - side * uy * h * 0.62)} ${round(y2 - uy * h + side * ux * h * 0.62)}`;
  return `M${x1} ${y1}L${x2} ${y2}M${wing(1)}L${x2} ${y2}L${wing(-1)}`;
}

/**
 * One batch at a time: each example's gradient is added onto the batch's
 * running total, head to tail, and the step goes the opposite way from the
 * total, scaled by η / |B|.
 */
export function BatchGradient({ formula, hint }: { formula: ReactNode; hint: ReactNode }) {
  const id = useId();
  // The batch being shown, how many of its examples have been added in so
  // far, and where the parameters are while they glide to its start.
  const [{ batch, added }, setRun] = useState({ batch: 0, added: BATCH });
  const [gliding, setGliding] = useState<Vector | null>(null);
  const timers = useRef<number[]>([]);
  const frame = useRef(0);

  useEffect(
    () => () => {
      timers.current.forEach(clearTimeout);
      cancelAnimationFrame(frame.current);
    },
    [],
  );

  function settle() {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    cancelAnimationFrame(frame.current);
    setGliding(null);
  }

  /** Takes the step, then gathers the next batch one example at a time. */
  function next() {
    settle();
    const target = batch === LAST ? 0 : batch + 1;
    if (target === 0 || prefersReducedMotion()) {
      setRun({ batch: target, added: BATCH });
      return;
    }
    const { from, to } = BATCHES[batch];
    const began = performance.now();
    const glide = (now: number) => {
      const t = Math.min(1, (now - began) / GLIDE);
      const eased = 1 - (1 - t) ** 3;
      setGliding([from[0] + (to[0] - from[0]) * eased, from[1] + (to[1] - from[1]) * eased]);
      if (t < 1) {
        frame.current = requestAnimationFrame(glide);
        return;
      }
      setGliding(null);
      setRun({ batch: target, added: 0 });
      for (let i = 1; i <= BATCH; i++) {
        timers.current.push(
          window.setTimeout(() => setRun({ batch: target, added: i }), i * BEAT),
        );
      }
    };
    setGliding(from);
    frame.current = requestAnimationFrame(glide);
  }

  const current = BATCHES[batch];
  const here = gliding ?? current.from;
  const ready = !gliding && added === BATCH;

  // The running total, as a chain of the examples' gradients so far.
  const tips = gliding ? [here] : chain(current).slice(0, added + 1);
  const total = sum(current.pieces);

  // Which examples of this epoch have been used, and which batch is under way.
  const group = batch % BATCHES_PER_EPOCH;
  const stateOf = (i: number) => {
    const g = Math.floor(i / BATCH);
    if (g < group) return "used";
    if (g === group && !gliding && i - g * BATCH < added) return "batch";
    return undefined;
  };

  return (
    <div>
      {formula}
      <div className={`mt-5 ${styles.plane}`}>
        <Graph
          width={W}
          height={H}
          lines={
            <>
              {/* The contours fade out at the edges, rather than being cut off by them. */}
              <defs>
                {(["x", "y"] as const).map((axis) => {
                  const edge = FADE / (axis === "x" ? W : H);
                  return (
                    <Fragment key={axis}>
                      <linearGradient id={`${id}-${axis}`} x2={axis === "x" ? 1 : 0} y2={axis === "y" ? 1 : 0}>
                        <stop offset={0} stopColor="#fff" stopOpacity={0} />
                        <stop offset={edge} stopColor="#fff" />
                        <stop offset={1 - edge} stopColor="#fff" />
                        <stop offset={1} stopColor="#fff" stopOpacity={0} />
                      </linearGradient>
                      <mask id={`${id}-${axis}-edges`}>
                        <rect width={W} height={H} fill={`url(#${id}-${axis})`} />
                      </mask>
                    </Fragment>
                  );
                })}
              </defs>
              <g mask={`url(#${id}-x-edges)`}>
                <g mask={`url(#${id}-y-edges)`}>
                  {CONTOURS.map((d) => (
                    <path key={d} className={styles.contour} d={d} />
                  ))}
                </g>
              </g>
              {BATCHES.slice(0, batch).map(({ from }, i) => (
                <circle key={i} className={gd.dot} data-ring="" cx={at(from)[0]} cy={at(from)[1]} r={3.6} />
              ))}
              {tips.slice(1).map((tip, i) => (
                <path key={i} className={styles.piece} d={arrow(tips[i], tip, 5)} />
              ))}
              {ready ? (
                <>
                  <path className={styles.total} d={arrow(here, plus(here, total), 6.5)} />
                  <path className={gd.step} d={arrow(here, current.to, 6.5)} />
                </>
              ) : null}
              <circle className={gd.dot} cx={at(here)[0]} cy={at(here)[1]} r={6} />
            </>
          }
        />
      </div>

      <div className="mt-4">
        <Graph
          width={W}
          height={ROW_H}
          lines={
            <>
              {EXAMPLES.map((i) => (
                <circle
                  key={i}
                  className={gd.example}
                  data-state={stateOf(i)}
                  cx={exampleX(i)}
                  cy={ROW_H / 2}
                  r={4.6}
                />
              ))}
              {EXAMPLES.filter((i) => (i + 1) % BATCH === 0).map((i) => (
                <line
                  key={i}
                  className={gd.update}
                  data-taken={Math.floor(i / BATCH) < group ? "" : undefined}
                  x1={exampleX(i) + 15}
                  y1={ROW_H / 2 - 8}
                  x2={exampleX(i) + 15}
                  y2={ROW_H / 2 + 8}
                />
              ))}
            </>
          }
        />
      </div>

      <p className="mt-5 text-center">
        <button type="button" className="control" onClick={next}>
          {batch === LAST ? "Start over" : "Next batch"}
        </button>
      </p>
      <p className="mt-5 text-center text-[0.875rem] text-muted italic">{hint}</p>
      <p aria-live="polite" className="sr-only">
        {ready
          ? `Epoch ${Math.floor(batch / BATCHES_PER_EPOCH) + 1}, batch ${group + 1} of ${BATCHES_PER_EPOCH}: the gradients of its ${BATCH} examples add up to the batch's gradient, and the step points the other way.`
          : ""}
      </p>
    </div>
  );
}
