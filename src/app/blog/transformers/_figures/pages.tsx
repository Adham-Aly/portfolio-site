"use client";

import { useState, type ReactNode } from "react";
import graph from "../../backpropagation/_figures/figures.module.css";
import { Graph, placer } from "../../backpropagation/_figures/graph";
import styles from "./figures.module.css";
import type { Matrix } from "./model";
import { Cells, Picks, largest } from "./parts";

const PITCH = 22;
const SLOT = 118;
const TOP = 6;
const NAMES = 24;

// How far apart two pages lie, across and up the drawing.
const DEPTH = 11;

type Layout = "tall" | "pages";

/**
 * Matrices that hold every head's part stacked on top of each other, and
 * the same parts as the pages of a 3D tensor. The first head's part is
 * blue, and the second's terracotta.
 */
export function Pages({
  matrices,
  start,
  labels,
  group,
}: {
  // Each matrix, as its name and its two heads' parts.
  matrices: readonly { name: ReactNode; parts: readonly [Matrix, Matrix] }[];
  // How the matrices are laid out to begin with.
  start: Layout;
  labels: Record<Layout, string>;
  // What the row of choices is, for assistive technology.
  group: string;
}) {
  const order: Layout[] = start === "tall" ? ["tall", "pages"] : ["pages", "tall"];
  const [chosen, setChosen] = useState(0);
  const pages = order[chosen] === "pages";

  const [rows, columns] = [matrices[0].parts[0].length, matrices[0].parts[0][0].length];
  const part = { width: columns * PITCH, height: rows * PITCH };
  const width = matrices.length * SLOT;
  const height = TOP + 2 * part.height + NAMES + 6;
  const at = placer(width, height);
  // To become pages, the first head's part comes forward and down to the
  // middle, and the second's goes up behind it.
  const slide = [
    [-DEPTH, part.height / 2 + DEPTH],
    [DEPTH, -part.height / 2 - DEPTH],
  ];

  return (
    <div>
      <Graph
        width={width}
        height={height}
        lines={matrices.map(({ parts }, index) => {
          const x = index * SLOT + (SLOT - part.width) / 2;
          const max = largest(...parts);
          return (
            <g key={index}>
              {/* The second head's part is drawn first, so that as a page it lies behind. */}
              {[1, 0].map((head) => (
                <g
                  key={head}
                  className={styles.page}
                  style={{
                    transform: pages
                      ? `translate(${slide[head][0]}px, ${slide[head][1]}px)`
                      : undefined,
                  }}
                >
                  <rect
                    className={styles.sheet}
                    style={{ strokeOpacity: pages ? 1 : 0 }}
                    x={x - 5}
                    y={TOP + head * part.height}
                    width={part.width + 10}
                    height={part.height}
                    rx={1.5}
                  />
                  <Cells
                    x={x}
                    y={TOP + head * part.height}
                    values={parts[head]}
                    max={max}
                    pitch={PITCH}
                    brackets={false}
                    tone={() => (head === 0 ? "a" : "b")}
                  />
                </g>
              ))}
              <g className={styles.fade} style={{ opacity: pages ? 0 : 1 }}>
                <path
                  className={styles.bracket}
                  d={`M${x} ${TOP - 1}h-4v${2 * part.height + 2}h4M${x + part.width} ${TOP - 1}h4v${2 * part.height + 2}h-4`}
                />
                <line
                  className={styles.split}
                  x1={x}
                  y1={TOP + part.height}
                  x2={x + part.width}
                  y2={TOP + part.height}
                />
              </g>
            </g>
          );
        })}
      >
        {matrices.map(({ name }, index) => (
          <span
            key={index}
            className={graph.label}
            style={at((index + 0.5) * SLOT, height - NAMES / 2)}
          >
            {name}
          </span>
        ))}
      </Graph>
      <Picks
        label={group}
        items={order.map((layout) => labels[layout])}
        chosen={chosen}
        onChoose={setChosen}
      />
    </div>
  );
}
