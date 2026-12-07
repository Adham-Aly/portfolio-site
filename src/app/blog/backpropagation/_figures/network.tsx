"use client";

import { useState, type ReactNode } from "react";
import styles from "./figures.module.css";
import { Graph, GraphNode, Swap, placer, type Tone } from "./graph";

const W = 480;
const H = 222;

// A 3-3-2 network feeding the cost. Each neuron past the input layer is drawn
// as its two variables: the weighted input z (hollow) and the activation a
// (solid). Biases, and the label that the cost compares against, are the small
// dots that drop in from above.
const INPUT_X = 34;
const HIDDEN = { z: 172, a: 212 };
const OUTPUT = { z: 332, a: 372 };
const COST = [446, 112] as const;
const INPUT_Y = [40, 112, 184];
const HIDDEN_Y = [40, 112, 184];
const OUTPUT_Y = [76, 148];
const RADIUS = 6.5;
const DROP = 27; // how far above its target a small dot sits

// The hidden neuron and the incoming weight that the formulas' indices j and
// k stand for in the drawing. (Among the outputs, names go on whichever one
// has room for them.)
const J = 1;
const K = 0;

type Mark = "self" | "from" | "faint";
type Marks = Record<string, Mark>;

export type NetworkLabel =
  | "z"
  | "zBar"
  | "a"
  | "aBar"
  | "aPrev"
  | "aOut"
  | "b"
  | "w"
  | "wNext"
  | "zNextBar"
  | "y";

type Placed = { label: NetworkLabel; x: number; y: number; tone: Tone; halo?: boolean };

// Where each name goes when it is shown. Names sitting on a line are placed
// along it and knock it out.
const SPOTS: Record<NetworkLabel, { x: number; y: number; halo?: boolean }> = {
  z: { x: HIDDEN.z, y: HIDDEN_Y[J] + 26 },
  zBar: { x: HIDDEN.z, y: HIDDEN_Y[J] + 26 },
  a: { x: HIDDEN.a, y: HIDDEN_Y[J] + 26 },
  aBar: { x: HIDDEN.a, y: HIDDEN_Y[J] + 26 },
  aPrev: { x: INPUT_X + 2, y: INPUT_Y[K] - 21 },
  aOut: { x: OUTPUT.a + 4, y: OUTPUT_Y[0] - 24 },
  b: { x: HIDDEN.z + 20, y: HIDDEN_Y[J] - DROP - 1 },
  w: { x: 84, y: along(INPUT_X, INPUT_Y[K], HIDDEN.z, HIDDEN_Y[J], 84), halo: true },
  wNext: { x: 272, y: along(HIDDEN.a, HIDDEN_Y[J], OUTPUT.z, OUTPUT_Y[1], 272), halo: true },
  zNextBar: { x: OUTPUT.z, y: OUTPUT_Y[1] + 26 },
  y: { x: COST[0] + 15, y: COST[1] - 13 - DROP + 6 },
};

/** The height of the line from (x1, y1) to (x2, y2) where it passes `x`. */
function along(x1: number, y1: number, x2: number, y2: number, x: number) {
  return y1 + ((y2 - y1) * (x - x1)) / (x2 - x1);
}

function label(name: NetworkLabel, tone: Tone): Placed {
  return { label: name, tone, ...SPOTS[name] };
}

const weightIn = (j: number, k: number) => `in${k}-hidden${j}`;
const weightOut = (k: number, j: number) => `hidden${j}-out${k}`;

type View = { marks: Marks; labels: Placed[] };

// What each choice lights up. Ink ("self") is the variable in question and
// colour ("from") is what it is computed from; "faint" is the same for the
// terms of a sum other than the one the formula's k points at.
const VIEWS = {
  local: {
    z: {
      marks: {
        [`hidden-z${J}`]: "self",
        [weightIn(J, 0)]: "from",
        [weightIn(J, 1)]: "faint",
        [weightIn(J, 2)]: "faint",
        in0: "from",
        in1: "faint",
        in2: "faint",
        [`hidden-b${J}`]: "from",
        [`hidden-stub${J}`]: "from",
      },
      labels: [label("z", "self"), label("aPrev", "a"), label("w", "a"), label("b", "a")],
    },
    a: {
      marks: { [`hidden-a${J}`]: "self", [`hidden-z${J}`]: "from", [`hidden-s${J}`]: "from" },
      labels: [label("a", "self"), label("z", "a")],
    },
    C: {
      marks: { cost: "self", "out-a0": "from", "out-c0": "from", "out-a1": "faint", "out-c1": "faint" },
      labels: [label("aOut", "a"), label("y", "self")],
    },
  },
  adjoint: {
    aOut: {
      marks: { "out-a0": "self", "out-c0": "from", cost: "from" },
      labels: [label("aOut", "self")],
    },
    z: {
      marks: { [`hidden-z${J}`]: "self", [`hidden-s${J}`]: "from", [`hidden-a${J}`]: "from" },
      labels: [label("z", "self"), label("aBar", "a")],
    },
    a: {
      marks: {
        [`hidden-a${J}`]: "self",
        [weightOut(0, J)]: "from",
        [weightOut(1, J)]: "from",
        "out-z0": "from",
        "out-z1": "from",
      },
      labels: [label("a", "self"), label("wNext", "a"), label("zNextBar", "a")],
    },
    b: {
      marks: { [`hidden-b${J}`]: "self", [`hidden-stub${J}`]: "from", [`hidden-z${J}`]: "from" },
      labels: [label("b", "self"), label("zBar", "a")],
    },
    w: {
      marks: { [weightIn(J, K)]: "self", [`hidden-z${J}`]: "from", in0: "from" },
      labels: [label("w", "self"), label("zBar", "a"), label("aPrev", "a")],
    },
  },
} satisfies Record<string, Record<string, View>>;

type Mode = keyof typeof VIEWS;

const at = placer(W, H);

function tone(mark: Mark | undefined): { "data-tone"?: Tone; "data-faint"?: "" } {
  return {
    "data-tone": mark === "self" ? "self" : mark ? "a" : undefined,
    "data-faint": mark === "faint" ? "" : undefined,
  };
}

/**
 * A small network drawn as its computational graph. Choosing a variable above
 * it marks that variable in ink and everything it is computed from in colour,
 * naming only what is marked.
 */
export function Network<M extends Mode>({
  mode,
  group,
  picks,
  names,
  cost,
  readouts,
}: {
  mode: M;
  // What the row of choices is, for assistive technology.
  group: string;
  picks: Record<keyof (typeof VIEWS)[M] & string, ReactNode>;
  names: Record<NetworkLabel, ReactNode>;
  cost: ReactNode;
  readouts: Record<keyof (typeof VIEWS)[M] & string, ReactNode>;
}) {
  const views = VIEWS[mode] as Record<string, View>;
  const keys = Object.keys(views) as (keyof (typeof VIEWS)[M] & string)[];
  const [chosen, setChosen] = useState(keys[0]);
  const { marks, labels } = views[chosen];
  const mark = (id: string) => tone(marks[id]);

  const layers = [
    { name: "hidden", ...HIDDEN, ys: HIDDEN_Y },
    { name: "out", ...OUTPUT, ys: OUTPUT_Y },
  ];

  return (
    <div>
      <div
        role="group"
        aria-label={group}
        className="flex flex-wrap justify-center gap-x-7 gap-y-3 text-[1rem]"
      >
        {keys.map((key) => (
          <button
            key={key}
            type="button"
            className={styles.pick}
            aria-pressed={key === chosen}
            onClick={() => setChosen(key)}
          >
            {picks[key]}
          </button>
        ))}
      </div>

      <div className="mt-7">
        <Graph
          width={W}
          height={H}
          lines={
            <>
              {layers.map((layer) =>
                layer.ys.map((y, index) => (
                  <rect
                    key={`${layer.name}${index}`}
                    className={styles.neuron}
                    x={layer.z - 15}
                    y={y - 15}
                    width={layer.a - layer.z + 30}
                    height={30}
                    rx={15}
                  />
                )),
              )}

              {HIDDEN_Y.map((y, j) =>
                INPUT_Y.map((inputY, k) => (
                  <line
                    key={weightIn(j, k)}
                    className={styles.edge}
                    {...mark(weightIn(j, k))}
                    x1={INPUT_X}
                    y1={inputY}
                    x2={HIDDEN.z}
                    y2={y}
                  />
                )),
              )}
              {OUTPUT_Y.map((y, k) =>
                HIDDEN_Y.map((hiddenY, j) => (
                  <line
                    key={weightOut(k, j)}
                    className={styles.edge}
                    {...mark(weightOut(k, j))}
                    x1={HIDDEN.a}
                    y1={hiddenY}
                    x2={OUTPUT.z}
                    y2={y}
                  />
                )),
              )}
              {OUTPUT_Y.map((y, k) => (
                <line
                  key={`out-c${k}`}
                  className={styles.edge}
                  {...mark(`out-c${k}`)}
                  x1={OUTPUT.a}
                  y1={y}
                  x2={COST[0]}
                  y2={COST[1]}
                />
              ))}
              <line
                className={styles.edge}
                x1={COST[0]}
                y1={COST[1] - 13 - DROP + 6}
                x2={COST[0]}
                y2={COST[1]}
              />

              {layers.map((layer) =>
                layer.ys.map((y, index) => (
                  <g key={`${layer.name}${index}`}>
                    <line
                      className={styles.edge}
                      {...mark(`${layer.name}-stub${index}`)}
                      x1={layer.z}
                      y1={y - DROP}
                      x2={layer.z}
                      y2={y}
                    />
                    <line
                      className={styles.edge}
                      {...mark(`${layer.name}-s${index}`)}
                      x1={layer.z}
                      y1={y}
                      x2={layer.a}
                      y2={y}
                    />
                    <circle
                      className={styles.dot}
                      data-kind="leaf"
                      {...mark(`${layer.name}-b${index}`)}
                      cx={layer.z}
                      cy={y - DROP}
                      r={2.4}
                    />
                    <circle
                      className={styles.dot}
                      data-kind="z"
                      {...mark(`${layer.name}-z${index}`)}
                      cx={layer.z}
                      cy={y}
                      r={RADIUS}
                    />
                    <circle
                      className={styles.dot}
                      data-kind="a"
                      {...mark(`${layer.name}-a${index}`)}
                      cx={layer.a}
                      cy={y}
                      r={RADIUS}
                    />
                  </g>
                )),
              )}
              {INPUT_Y.map((y, k) => (
                <circle
                  key={k}
                  className={styles.dot}
                  data-kind="a"
                  {...mark(`in${k}`)}
                  cx={INPUT_X}
                  cy={y}
                  r={RADIUS}
                />
              ))}
              <circle
                className={styles.dot}
                data-kind="leaf"
                cx={COST[0]}
                cy={COST[1] - 13 - DROP + 6}
                r={2.4}
              />
            </>
          }
        >
          <GraphNode style={at(...COST)} tone={tone(marks.cost)["data-tone"]}>
            {cost}
          </GraphNode>
          {labels.map((placed) => (
            <span
              key={placed.label}
              className={styles.label}
              style={at(placed.x, placed.y)}
              data-tone={placed.tone}
              data-halo={placed.halo ? "" : undefined}
            >
              {names[placed.label]}
            </span>
          ))}
        </Graph>
      </div>

      <Swap current={chosen} items={readouts} className="mt-3" />
    </div>
  );
}
