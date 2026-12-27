import { Tex } from "@/components/math";
import graph from "../../backpropagation/_figures/figures.module.css";
import { Graph, placer } from "../../backpropagation/_figures/graph";
import styles from "./figures.module.css";
import { DOWN, RIGHT, UP, chevron } from "./parts";

// One transformer block, as the path the token vectors take through it. It
// is static, one drawing per step of the block, so it renders entirely on
// the server.

/** The steps of a block that the post stops at, in order. */
export type BlockStep = "norm1" | "attention" | "add1" | "norm2" | "add2";

type Tone = "self" | "a" | "b";

const W = 440;
const H = 90;

// The token vectors run along the top, and each half of the block reads
// from them, underneath, and adds what it finds back onto them.
const STREAM = 22;
const BRANCH = 66;
const RING = 8;

const X = {
  in: 22,
  norm1: 56,
  attention: 164,
  mid: 218,
  norm2: 270,
  mlp: 356,
  out: 408,
};

type Half = {
  from: number;
  norm: number;
  layer: number;
  to: number;
  // Where the arrowhead between the two boxes sits.
  between: number;
};

const HALVES: Half[] = [
  { from: X.in + 18, norm: X.norm1, layer: X.attention, to: X.mid - 22, between: 116 },
  { from: X.mid + 22, norm: X.norm2, layer: X.mlp, to: X.out - 24, between: 326 },
];

/**
 * What is marked at each step: the thing being computed in ink, and what it
 * is computed from in colour. The parts of the first half are numbered 1,
 * and those of the second half 2: `stem` and `rest` are the two stretches of
 * the top line before a ring, `drop` goes down to the LayerNorm, `across`
 * joins the two boxes, `rise` comes back up, and `on` leaves the ring.
 */
const MARKS: Record<BlockStep, Record<string, Tone>> = {
  norm1: { norm1: "self", in: "a", stem1: "a", drop1: "a" },
  attention: { layer1: "self", norm1: "a", across1: "a" },
  add1: {
    mid: "self",
    ring1: "self",
    on1: "self",
    in: "a",
    stem1: "a",
    rest1: "a",
    layer1: "b",
    rise1: "b",
  },
  norm2: { norm2: "self", mid: "a", stem2: "a", drop2: "a" },
  add2: {
    out: "self",
    ring2: "self",
    on2: "self",
    mid: "a",
    stem2: "a",
    rest2: "a",
    layer2: "b",
    rise2: "b",
  },
};

const at = placer(W, H);

/**
 * A transformer block, with one of its steps marked. With no `step`, it is
 * the block before anything has gone through it.
 */
export function BlockMap({ step, label }: { step?: BlockStep; label: string }) {
  const marks = step ? MARKS[step] : {};
  // Before anything is marked, the matrices are simply named, in ink.
  const name = (id: string) => marks[id] ?? (step ? undefined : "self");
  const edge = (id: string, d: string) => (
    <path key={id} className={graph.edge} data-tone={marks[id]} d={d} />
  );

  return (
    <div className="block-map" role="img" aria-label={label}>
      <Graph
        width={W}
        height={H}
        lines={HALVES.map(({ from, norm, layer, to, between }, index) => {
          const n = index + 1;
          return (
            <g key={n}>
              {edge(`stem${n}`, `M${from} ${STREAM}H${norm}`)}
              {edge(
                `rest${n}`,
                `M${norm} ${STREAM}H${layer - RING}${chevron(layer - RING - 1, STREAM, RIGHT)}`,
              )}
              {edge(`drop${n}`, `M${norm} ${STREAM}V${BRANCH}${chevron(norm, 43, DOWN)}`)}
              {edge(`across${n}`, `M${norm} ${BRANCH}H${layer}${chevron(between, BRANCH, RIGHT)}`)}
              {edge(
                `rise${n}`,
                `M${layer} ${BRANCH}V${STREAM + RING}${chevron(layer, STREAM + RING + 1, UP)}`,
              )}
              {edge(`on${n}`, `M${layer + RING} ${STREAM}H${to}`)}
              <circle
                className={styles.plus}
                data-tone={marks[`ring${n}`]}
                cx={layer}
                cy={STREAM}
                r={RING}
              />
              <path
                className={styles.plus}
                data-tone={marks[`ring${n}`]}
                d={`M${layer - 4} ${STREAM}h8M${layer} ${STREAM - 4}v8`}
              />
            </g>
          );
        })}
      >
        <span className={graph.label} data-tone={name("in")} style={at(X.in, STREAM)}>
          <Tex tex={String.raw`X^{\text{in}}`} />
        </span>
        <span className={graph.label} data-tone={name("mid")} style={at(X.mid, STREAM)}>
          <Tex tex={String.raw`X^{\text{mid}}`} />
        </span>
        <span className={graph.label} data-tone={name("out")} style={at(X.out, STREAM)}>
          <Tex tex={String.raw`X^{\text{out}}`} />
        </span>
        <span className={styles.box} data-tone={marks.norm1} style={at(X.norm1, BRANCH)}>
          LayerNorm
        </span>
        <span className={styles.box} data-tone={marks.layer1} style={at(X.attention, BRANCH)}>
          attention
        </span>
        <span className={styles.box} data-tone={marks.norm2} style={at(X.norm2, BRANCH)}>
          LayerNorm
        </span>
        <span className={styles.box} data-tone={marks.layer2} style={at(X.mlp, BRANCH)}>
          MLP
        </span>
      </Graph>
    </div>
  );
}
