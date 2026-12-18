"use client";

import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import { BlockSvg } from "@/components/landscape/diagram-svg";
import type { StageOptions } from "@/components/landscape/stage";
import { StageView } from "@/components/landscape/stage-view";
import { block, fmt } from "@/lib/block-diagram";
import { BAND_HIGH, INK, PAPER } from "@/lib/landscape-palette";
import graph from "../../backpropagation/_figures/figures.module.css";
import { Graph, Swap } from "../../backpropagation/_figures/graph";
import type { ApproachesScene, Progress, RunPath } from "./approaches-scene";
import styles from "./figures.module.css";
import { PLANE_SIZE, descendPlane, planeSurface } from "./model";
import { prefersReducedMotion } from "./plot";

const EPOCHS = 6;
// How long each example takes, the same for all three approaches.
const BEAT = 170;

export type Approach = "full" | "mini" | "stochastic";

const BATCH: Record<Approach, number> = { full: PLANE_SIZE, mini: 3, stochastic: 1 };

// Every run in full: changing approach or epoch only changes how much is shown.
const PATHS: Record<Approach, RunPath> = {
  full: descent(BATCH.full),
  mini: descent(BATCH.mini),
  stochastic: descent(BATCH.stochastic),
};

function descent(batch: number): RunPath {
  return {
    points: descendPlane(batch, EPOCHS),
    stepsPerEpoch: PLANE_SIZE / batch,
    // A step is over before the next one is due.
    glide: Math.min(batch * BEAT, 420) / 1000,
  };
}

// What each path looks like, for anyone who can't see it.
const SHAPES: Record<Approach, string> = {
  full: "The path heads smoothly down towards the lowest point, in one step per epoch.",
  mini: "The path wavers on its way down to the lowest point, in four steps per epoch, then hovers around it.",
  stochastic:
    "The path zigzags down in twelve steps per epoch, then keeps wandering around the lowest point.",
};

// The row of examples.
const W = 420;
const H = 24;
const SPACING = 17;
const GAP = 15;
const EXAMPLES = Array.from({ length: PLANE_SIZE }, (_, i) => i);

/** Where each example sits in its row, with a gap after every batch. */
function layout(batch: number) {
  const place = (i: number) => i * SPACING + Math.floor(i / batch) * GAP;
  const left = (W - place(PLANE_SIZE - 1) - SPACING / 2) / 2;
  return (i: number) => left + place(i);
}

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
  axes: { theta1: ReactNode; theta2: ReactNode; loss: ReactNode };
  hint: ReactNode;
}) {
  const shapeId = useId();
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
  const steps = Math.floor(seen / batch);
  const moving = seen < until;
  const last = until === PLANE_SIZE * EPOCHS;

  // The epoch in progress, and how many of its examples have been used.
  const epoch = Math.ceil(until / PLANE_SIZE) - 1;
  const used = seen - epoch * PLANE_SIZE;

  const sceneRef = useRef<ApproachesScene<Approach> | null>(null);
  const progress = useMemo(() => ({ run: approach, steps, epoch }), [approach, steps, epoch]);
  // For the scene to start from, whenever it has loaded.
  const progressRef = useRef(progress);
  useEffect(() => {
    progressRef.current = progress;
    sceneRef.current?.show(progress);
  }, [progress]);

  async function load() {
    const { createApproachesScene } = await import("./approaches-scene");
    return (host: HTMLElement, options: StageOptions) =>
      createApproachesScene(host, planeSurface(), PATHS, progressRef.current, options);
  }

  const exampleX = layout(batch);
  const stateOf = (i: number) => {
    if (i >= used) return undefined;
    // The batch being gathered, or the one the last step was taken on.
    const current = Math.floor((used - 1) / batch);
    return Math.floor(i / batch) === current ? "batch" : "used";
  };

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

      <div className={styles.surface}>
        <StageView
          sceneRef={sceneRef}
          load={load}
          whenNear
          label="The average cost function as a surface over two parameters, with gradient descent stepping down it. Use the arrow keys to turn it."
          describedBy={shapeId}
          axes={axes}
          still={<Still {...progress} />}
        />
      </div>
      <p id={shapeId} className="sr-only">
        {SHAPES[approach]}
      </p>

      <Graph
        width={W}
        height={H}
        lines={
          <>
            {EXAMPLES.map((i) => (
              <circle
                key={i}
                className={styles.example}
                data-state={stateOf(i)}
                cx={exampleX(i)}
                cy={H / 2}
                r={4.6}
              />
            ))}
            {EXAMPLES.filter((i) => (i + 1) % batch === 0).map((i) => (
              <line
                key={i}
                className={styles.update}
                data-taken={i < used ? "" : undefined}
                x1={exampleX(i) + 14}
                y1={H / 2 - 8}
                x2={exampleX(i) + 14}
                y2={H / 2 + 8}
              />
            ))}
          </>
        }
      />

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

/** The run as a still drawing, where the live one can't be shown. */
function Still({ run, steps, epoch }: Progress<Approach>) {
  const drawing = useMemo(() => block(planeSurface()), []);
  const { points, stepsPerEpoch } = PATHS[run];

  // The steps from one point to another, along the ground.
  const path = (from: number, to: number) => {
    let d = `M${fmt(drawing.place(...points[from]))}`;
    for (let i = from; i < to; i++) {
      const [[ax, ay], [bx, by]] = [points[i], points[i + 1]];
      for (let t = 0.125; t <= 1; t += 0.125) {
        d += `L${fmt(drawing.place(ax + (bx - ax) * t, ay + (by - ay) * t))}`;
      }
    }
    return d;
  };
  const before = epoch * stepsPerEpoch;
  const dot = (i: number) => {
    const [cx, cy] = drawing.place(...points[i]);
    return { cx, cy };
  };
  const line = { fill: "none", strokeLinecap: "round", strokeLinejoin: "round" } as const;

  return (
    <BlockSvg block={drawing} className="h-auto max-h-[85%] w-auto max-w-[92%]">
      <path d={path(0, before)} {...line} stroke={BAND_HIGH} strokeWidth={2} strokeOpacity={0.4} />
      <path d={path(before, steps)} {...line} stroke={PAPER} strokeWidth={6.4} />
      <path d={path(before, steps)} {...line} stroke={BAND_HIGH} strokeWidth={3.2} />
      {points.slice(before, steps).map((_, i) => (
        <circle key={i} {...dot(before + i)} r={3} fill={INK} />
      ))}
      <circle {...dot(0)} r={6} fill={PAPER} stroke={INK} strokeWidth={2} />
      <circle {...dot(steps)} r={6.5} fill={BAND_HIGH} stroke={INK} strokeWidth={1.5} />
    </BlockSvg>
  );
}
