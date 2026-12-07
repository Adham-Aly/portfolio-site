import { Tex } from "@/components/math";
import styles from "./figures.module.css";
import { Graph, GraphNode, placer, type Tone } from "./graph";

// The worked example's graph: u = xy, v = x², z = uv. It is static, one
// drawing per step of the backward pass, so it renders entirely on the server.

type Node = "z" | "u" | "v" | "x" | "y";

const W = 200;
const H = 210;

// v sits over x and u over y, so no two edges cross.
const POINTS: Record<Node, [number, number]> = {
  z: [100, 22],
  v: [50, 105],
  u: [150, 105],
  x: [50, 188],
  y: [150, 188],
};

/** The nodes each one feeds, in the order their terms are written. */
const FEEDS: Record<Node, Node[]> = {
  z: [],
  u: ["z"],
  v: ["z"],
  x: ["u", "v"],
  y: ["u"],
};

/** The order the backward pass visits the nodes in. */
const ORDER: Node[] = ["z", "u", "v", "x", "y"];

const EDGES = ORDER.flatMap((from) => FEEDS[from].map((to) => ({ from, to })));

const TERMS: Tone[] = ["a", "b"];

const at = placer(W, H);

/**
 * The graph partway through the backward pass. The adjoint being computed
 * is in ink, the adjoints it is computed from (and the edges whose local
 * derivatives it uses) are in the colours of their terms, and every node
 * whose adjoint is already known wears its bar. With no `current`, it is the
 * graph before the pass begins.
 */
export function BackwardStep({ current, label }: { current?: Node; label: string }) {
  const reached = current ? ORDER.indexOf(current) : -1;
  const feeds = current ? FEEDS[current] : [];
  const tone = (node: Node): Tone | undefined => {
    if (node === current) return "self";
    const term = feeds.indexOf(node);
    if (term !== -1) return TERMS[term];
    return ORDER.indexOf(node) < reached ? "done" : undefined;
  };

  return (
    <div className="backward-step" role="img" aria-label={label}>
      <div className="mx-auto max-w-[12.5rem]">
        <Graph
          width={W}
          height={H}
          lines={EDGES.map(({ from, to }) => (
            <line
              key={`${from}${to}`}
              className={styles.edge}
              data-tone={from === current ? TERMS[feeds.indexOf(to)] : undefined}
              x1={POINTS[from][0]}
              y1={POINTS[from][1]}
              x2={POINTS[to][0]}
              y2={POINTS[to][1]}
            />
          ))}
        >
          {ORDER.map((node) => {
            const t = tone(node);
            return (
              <GraphNode key={node} style={at(...POINTS[node])} tone={t}>
                <Tex tex={t ? String.raw`\bar{${node}}` : node} />
              </GraphNode>
            );
          })}
        </Graph>
      </div>
    </div>
  );
}
