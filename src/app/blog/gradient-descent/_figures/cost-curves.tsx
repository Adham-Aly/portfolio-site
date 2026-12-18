"use client";

import { useState, type ReactNode } from "react";
import graph from "../../backpropagation/_figures/figures.module.css";
import { GraphNode, placer } from "../../backpropagation/_figures/graph";
import styles from "./figures.module.css";
import { EXAMPLES, THETA_MAX, THETA_MIN, averageCost, exampleCost } from "./model";
import { Scrub, curve, position, scale } from "./plot";

const W = 420;
const H = 262;
const START = 24;
const END = 372;
const AXIS = 236;
const STEPS = 200;

const x = position(THETA_MIN, THETA_MAX, START, END);
const y = position(0, 1.3, 210, 14);
const theta = scale(0, STEPS, THETA_MIN, THETA_MAX);

// Where each curve's name goes, beside its right end. The second and third
// end almost together, so their names part to keep clear of each other.
const ENDS = EXAMPLES.map((example) => y(exampleCost(example, THETA_MAX)));
const NUDGE = [0, 6, -6];

const at = placer(W, H);
const draw = (cost: (theta: number) => number) =>
  curve(THETA_MIN, THETA_MAX, 140, (t) => [x(t), y(cost(t))]);

const EXAMPLE_PATHS = EXAMPLES.map((example) => draw((t) => exampleCost(example, t)));
const AVERAGE_PATH = draw(averageCost);

/**
 * Each example's cost function, and their average. Moving θ moves every
 * function's input at once, since they all share the network's parameters.
 */
export function CostCurves({
  names,
  hint,
}: {
  names: { theta: ReactNode; average: ReactNode; examples: ReactNode[] };
  hint: ReactNode;
}) {
  const [step, setStep] = useState(56);
  const t = theta(step);
  const costs = EXAMPLES.map((example) => exampleCost(example, t));
  const average = averageCost(t);

  return (
    <div>
      <Scrub
        width={W}
        height={H}
        start={START}
        end={END}
        axis={AXIS}
        max={STEPS}
        value={step}
        onChange={setStep}
        label="The parameter θ"
        valueText={`The average cost is ${average.toFixed(2)}; the examples' costs are ${costs
          .map((cost) => cost.toFixed(2))
          .join(", ")}`}
        lines={
          <>
            <line className={styles.axis} x1={START} y1={AXIS} x2={END} y2={AXIS} />
            <line
              className={styles.guide}
              x1={x(t)}
              y1={AXIS}
              x2={x(t)}
              y2={y(Math.max(...costs))}
            />
            {EXAMPLE_PATHS.map((d) => (
              <path key={d} className={styles.curve} data-tone="a" d={d} />
            ))}
            <path className={styles.curve} d={AVERAGE_PATH} />
            {costs.map((cost, i) => (
              <circle key={i} className={styles.dot} data-tone="a" cx={x(t)} cy={y(cost)} r={4.2} />
            ))}
            <circle className={styles.dot} cx={x(t)} cy={y(average)} r={6} />
          </>
        }
        handle={
          <GraphNode style={at(x(t), AXIS)} tone="self">
            {names.theta}
          </GraphNode>
        }
      >
        {names.examples.map((name, i) => (
          <span
            key={i}
            className={graph.label}
            data-tone="a"
            style={at(END + 18, ENDS[i] + NUDGE[i])}
          >
            {name}
          </span>
        ))}
        <span
          className={graph.label}
          data-tone="self"
          style={at(END + 18, y(averageCost(THETA_MAX)))}
        >
          {names.average}
        </span>
      </Scrub>
      <p className="mt-5 text-center text-[0.875rem] text-muted italic">{hint}</p>
    </div>
  );
}
