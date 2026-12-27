"use client";

import { useState, type ReactNode } from "react";
import graph from "../../backpropagation/_figures/figures.module.css";
import { Graph, GraphNode, placer } from "../../backpropagation/_figures/graph";
import styles from "./figures.module.css";
import { TOKENS, VOCAB, NEXT } from "./model";
import { Picks, arrow } from "./parts";

const W = 456;
const H = 126;
const ROW = 84;

const TEXT = 62;
const MODEL = { x: 230, width: 120, height: 44 };
const PARAMETERS = 22;
const OUTPUT = 356;
const LOSS = 436;

const at = placer(W, H);

/**
 * The model as a function of two things, its input and its parameters. What
 * is in colour is what we vary: the parameters when it is being trained
 * (where its output goes on into a loss), and the input when it is run.
 */
export function NextToken({
  names,
  modes,
}: {
  names: { input: ReactNode; parameters: ReactNode; loss: ReactNode };
  modes: [training: string, inference: string];
}) {
  const [mode, setMode] = useState(1);
  const training = mode === 0;
  const left = MODEL.x - MODEL.width / 2;
  const right = MODEL.x + MODEL.width / 2;

  return (
    <div>
      <Graph
        width={W}
        height={H}
        lines={
          <>
            <path
              className={graph.edge}
              data-tone={training ? undefined : "a"}
              d={arrow(TEXT + 50, ROW, left - 5, ROW)}
            />
            <path
              className={graph.edge}
              data-tone={training ? "a" : undefined}
              d={arrow(MODEL.x, PARAMETERS + 17, MODEL.x, ROW - MODEL.height / 2 - 5)}
            />
            <rect
              className={styles.step}
              x={left}
              y={ROW - MODEL.height / 2}
              width={MODEL.width}
              height={MODEL.height}
              rx={3}
            />
            <path className={graph.edge} d={arrow(right + 5, ROW, OUTPUT - 26, ROW)} />
            <path
              className={`${graph.edge} ${styles.fade}`}
              style={{ opacity: training ? 1 : 0 }}
              d={arrow(OUTPUT + 26, ROW, LOSS - 21, ROW)}
            />
          </>
        }
      >
        <span className={styles.word} data-tone={training ? undefined : "a"} style={at(TEXT, ROW)}>
          {TOKENS.join(" ")}
        </span>
        <span
          className={graph.label}
          data-tone={training ? undefined : "a"}
          style={at(TEXT, ROW + 25)}
        >
          {names.input}
        </span>
        <span className={styles.word} style={at(MODEL.x, ROW)}>
          transformer
        </span>
        <GraphNode style={at(MODEL.x, PARAMETERS)} tone={training ? "a" : undefined}>
          {names.parameters}
        </GraphNode>
        <span
          className={styles.word}
          data-tone={training ? undefined : "self"}
          style={at(OUTPUT, ROW)}
        >
          {VOCAB[NEXT[NEXT.length - 1]]}
        </span>
        <GraphNode
          style={{
            ...at(LOSS, ROW),
            opacity: training ? 1 : 0,
            transition: "opacity 0.45s ease",
          }}
          tone="self"
        >
          {names.loss}
        </GraphNode>
      </Graph>
      <Picks label="What the model is doing" items={modes} chosen={mode} onChoose={setMode} />
    </div>
  );
}
