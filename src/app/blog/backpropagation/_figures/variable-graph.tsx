"use client";

import { useState, type ReactNode } from "react";
import styles from "./figures.module.css";
import { Graph, GraphNode, Swap, placer, type Tone } from "./graph";
import { VARIABLES, fedBy, inputsOf, type Variable } from "./mock-graph";

const W = 280;
const H = 292;

const POINTS: Record<Variable, [number, number]> = {
  z: [140, 24],
  u: [70, 105],
  v: [210, 105],
  x: [70, 186],
  y: [210, 186],
  s: [70, 267],
  t: [210, 267],
};

// Every edge runs from an input up to the variable computed from it.
const EDGES = VARIABLES.flatMap((to) => inputsOf(to).map((from) => ({ from, to })));

const TONES: Tone[] = ["a", "b"];

const at = placer(W, H);

/**
 * The example's computational graph, read in one of two directions.
 *
 * "local" looks down from a variable to its inputs: one local derivative per
 * incoming edge. "adjoint" looks up from a variable to the ones it feeds: one
 * term of its adjoint per outgoing edge.
 */
export function VariableGraph({
  mode,
  initial,
  names,
  barred,
  readouts,
  hint,
}: {
  mode: "local" | "adjoint";
  initial: Variable;
  names: Record<Variable, ReactNode>;
  // The same letters with a bar on top, for adjoints.
  barred?: Record<Variable, ReactNode>;
  // What to show beside the graph for each variable that can be chosen.
  readouts: Partial<Record<Variable, ReactNode>>;
  hint: ReactNode;
}) {
  const [chosen, setChosen] = useState(initial);
  const partners = mode === "local" ? inputsOf(chosen) : fedBy(chosen);
  const toneOf = (variable: Variable): Tone | undefined =>
    variable === chosen ? "self" : TONES[partners.indexOf(variable)];

  return (
    <div>
      <div className="flex flex-col items-center gap-7 sm:flex-row sm:justify-center sm:gap-14">
        <div className="w-full max-w-[17.5rem] shrink-0">
          <Graph
            width={W}
            height={H}
            lines={EDGES.map(({ from, to }) => {
              // An edge lights up when it touches the chosen variable on the
              // side this mode looks at, in the colour of its other end.
              const [other, anchor] = mode === "local" ? [from, to] : [to, from];
              return (
                <line
                  key={`${from}${to}`}
                  className={styles.edge}
                  data-tone={anchor === chosen ? toneOf(other) : undefined}
                  x1={POINTS[from][0]}
                  y1={POINTS[from][1]}
                  x2={POINTS[to][0]}
                  y2={POINTS[to][1]}
                />
              );
            })}
          >
            {VARIABLES.map((variable) => {
              const tone = toneOf(variable);
              return (
                <GraphNode
                  key={variable}
                  style={at(...POINTS[variable])}
                  tone={tone}
                  pressed={variable === chosen}
                  name={variable}
                  onSelect={readouts[variable] ? () => setChosen(variable) : undefined}
                >
                  {barred && tone ? barred[variable] : names[variable]}
                </GraphNode>
              );
            })}
          </Graph>
        </div>

        <Swap current={chosen} items={readouts} />
      </div>

      <p className="mt-6 text-center text-[0.875rem] text-muted italic">{hint}</p>
    </div>
  );
}
