"use client";

import { useState, type CSSProperties, type ReactNode } from "react";
import styles from "./figures.module.css";
import { Graph, GraphNode, placer } from "./graph";

const W = 420;
const H = 266;

// The tree for z(x, y) with x(s, t) and y(s, t): s and t each hang off both
// branches, so each is reached from z along two paths.
type Point = "z" | "x" | "y" | "xs" | "xt" | "ys" | "yt";

const POINTS: Record<Point, [number, number]> = {
  z: [210, 22],
  x: [100, 128],
  y: [320, 128],
  xs: [40, 244],
  xt: [160, 244],
  ys: [260, 244],
  yt: [380, 244],
};

export type Leaf = "s" | "t";
export type TreeEdge = "zx" | "zy" | "xs" | "xt" | "ys" | "yt";

// `path` is the branch an edge belongs to (a through x, b through y), `side`
// which side of the line its derivative is written on, and `delay` when it is
// drawn as a path is traced from the top.
const EDGES: {
  id: TreeEdge;
  from: Point;
  to: Point;
  path: "a" | "b";
  leaf?: Leaf;
  side: -1 | 1;
  delay: number;
}[] = [
  { id: "zx", from: "z", to: "x", path: "a", side: -1, delay: 0 },
  { id: "xs", from: "x", to: "xs", path: "a", leaf: "s", side: -1, delay: 0.3 },
  { id: "xt", from: "x", to: "xt", path: "a", leaf: "t", side: 1, delay: 0.3 },
  { id: "zy", from: "z", to: "y", path: "b", side: 1, delay: 0.8 },
  { id: "ys", from: "y", to: "ys", path: "b", leaf: "s", side: -1, delay: 1.1 },
  { id: "yt", from: "y", to: "yt", path: "b", leaf: "t", side: 1, delay: 1.1 },
];

const LEAVES: { point: Point; leaf: Leaf }[] = [
  { point: "xs", leaf: "s" },
  { point: "xt", leaf: "t" },
  { point: "ys", leaf: "s" },
  { point: "yt", leaf: "t" },
];

const at = placer(W, H);

/**
 * The chain rule as a tree. Choosing s or t traces every path down to it from
 * z, one after the other, while the formula above gains the matching term.
 */
export function ChainTree({
  nodes,
  edges,
  formulas,
  hint,
}: {
  nodes: Record<"z" | "x" | "y" | Leaf, ReactNode>;
  edges: Record<TreeEdge, ReactNode>;
  formulas: Record<Leaf, ReactNode>;
  hint: ReactNode;
}) {
  // `run` counts choices, so choosing the same letter again replays it. The
  // first render is already complete: nothing moves until the reader acts.
  const [{ leaf, run }, setChoice] = useState<{ leaf: Leaf; run: number }>({ leaf: "s", run: 0 });
  const choose = (next: Leaf) => setChoice({ leaf: next, run: run + 1 });
  const active = (edge: (typeof EDGES)[number]) => !edge.leaf || edge.leaf === leaf;

  return (
    <div className={run > 0 ? styles.animate : undefined}>
      <div key={`${leaf}-${run}`} className="math-block text-center" aria-live="polite">
        {formulas[leaf]}
      </div>

      <div className="mt-6">
        <Graph
          width={W}
          height={H}
          lines={
            <>
              {EDGES.map((edge) => (
                <line
                  key={edge.id}
                  className={styles.edge}
                  x1={POINTS[edge.from][0]}
                  y1={POINTS[edge.from][1]}
                  x2={POINTS[edge.to][0]}
                  y2={POINTS[edge.to][1]}
                />
              ))}
              {EDGES.filter(active).map((edge) => (
                <line
                  key={`${edge.id}-${run}`}
                  className={`${styles.edge} ${styles.trace}`}
                  data-tone={edge.path}
                  pathLength={1}
                  style={{ "--delay": `${edge.delay}s` } as CSSProperties}
                  x1={POINTS[edge.from][0]}
                  y1={POINTS[edge.from][1]}
                  x2={POINTS[edge.to][0]}
                  y2={POINTS[edge.to][1]}
                />
              ))}
            </>
          }
        >
          {EDGES.map((edge) => {
            const [x1, y1] = POINTS[edge.from];
            const [x2, y2] = POINTS[edge.to];
            return (
              <span
                key={edge.id}
                className={styles.label}
                style={{
                  ...at((x1 + x2) / 2 + edge.side * 27, (y1 + y2) / 2 - 3),
                  // Once the reader is tracing paths, a derivative takes its
                  // colour as its edge is drawn.
                  transitionDelay: run > 0 && active(edge) ? `${edge.delay}s` : undefined,
                }}
                data-tone={active(edge) ? edge.path : undefined}
                data-off={active(edge) ? undefined : ""}
              >
                {edges[edge.id]}
              </span>
            );
          })}

          <GraphNode style={at(...POINTS.z)}>{nodes.z}</GraphNode>
          <GraphNode style={at(...POINTS.x)} tone="a">
            {nodes.x}
          </GraphNode>
          <GraphNode style={at(...POINTS.y)} tone="b">
            {nodes.y}
          </GraphNode>
          {LEAVES.map(({ point, leaf: letter }) => (
            <GraphNode
              key={point}
              style={at(...POINTS[point])}
              tone={letter === leaf ? "self" : undefined}
              pressed={letter === leaf}
              name={`Differentiate z with respect to ${letter}`}
              onSelect={() => choose(letter)}
            >
              {nodes[letter]}
            </GraphNode>
          ))}
        </Graph>
      </div>

      <p className="mt-5 text-center text-[0.875rem] text-muted italic">{hint}</p>
    </div>
  );
}
