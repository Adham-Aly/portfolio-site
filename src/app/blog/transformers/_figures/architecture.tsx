"use client";

import { useState, type ReactNode } from "react";
import graph from "../../backpropagation/_figures/figures.module.css";
import { Graph, placer } from "../../backpropagation/_figures/graph";
import styles from "./figures.module.css";
import { NEXT, TOKENS, VOCAB } from "./model";
import { DOWN, Hint, chevron, type Tone } from "./parts";

const W = 440;
const H = 398;

// One line per token, running down the page.
const STREAMS = [170, 250, 330];
const TOKEN = 16;
const EMBEDDING = 56;
const UNEMBEDDING = 344;
const OUTPUT = 384;
const DOTS = 308;

// A block: a frame, a band of attention that every line crosses, and an MLP
// on each line.
const BLOCKS = [84, 196].map((top) => ({
  top,
  bottom: top + 92,
  attention: top + 26,
  mlp: top + 66,
}));
const FRAME = { left: 138, right: 362 };
const BAND = { left: 150, right: 350, height: 24 };
const UNIT = 10;

const LABELS = 126;

const at = placer(W, H);

/** A line from one height to another, down a token's stream. */
const down = (x: number, from: number, to: number) => `M${x} ${from}V${to}`;

/**
 * The whole model, from the input tokens to a predicted next token under
 * each of them. Choosing a token traces what its prediction is made from:
 * its own line, in ink, and the lines of the tokens before it, which every
 * attention block lets it read from.
 */
export function Architecture({ hint }: { hint: ReactNode }) {
  const [chosen, setChosen] = useState(TOKENS.length - 1);

  // A token's line, above the dots that stand for the blocks not drawn.
  const tone = (token: number): Tone | undefined =>
    token === chosen ? "self" : token < chosen ? "a" : "off";
  // And below them, where only its own prediction is left to make.
  const after = (token: number): Tone | undefined =>
    token === chosen ? "self" : token < chosen ? undefined : "off";
  const edge = (key: string, shade: Tone | undefined, d: string) => (
    <path
      key={key}
      className={graph.edge}
      data-tone={shade === "off" ? undefined : shade}
      data-faint={shade === "off" ? "" : undefined}
      d={d}
    />
  );

  return (
    <div>
      <Graph
        width={W}
        height={H}
        lines={
          <>
            {BLOCKS.map(({ top, bottom }) => (
              <rect
                key={top}
                className={styles.frame}
                x={FRAME.left}
                y={top}
                width={FRAME.right - FRAME.left}
                height={bottom - top}
                rx={4}
              />
            ))}

            {STREAMS.map((x, token) => {
              const shade = tone(token);
              return (
                <g key={token}>
                  {edge("in", shade, down(x, TOKEN + 13, EMBEDDING - UNIT))}
                  {edge("to0", shade, down(x, EMBEDDING + UNIT, BLOCKS[0].attention))}
                  {BLOCKS.map(({ attention, mlp, bottom }, block) => {
                    const next = BLOCKS[block + 1];
                    return (
                      <g key={block}>
                        {edge("mlp", shade, down(x, attention, mlp - UNIT))}
                        {edge(
                          "out",
                          shade,
                          down(x, mlp + UNIT, next ? next.attention : bottom + 9),
                        )}
                      </g>
                    );
                  })}
                  {edge("last", after(token), down(x, DOTS + 13, UNEMBEDDING - UNIT))}
                  {edge(
                    "word",
                    after(token),
                    down(x, UNEMBEDDING + UNIT, OUTPUT - 13) + chevron(x, OUTPUT - 12, DOWN),
                  )}
                </g>
              );
            })}

            {BLOCKS.map(({ attention }) => (
              <g key={attention}>
                <rect
                  className={styles.step}
                  x={BAND.left}
                  y={attention - BAND.height / 2}
                  width={BAND.right - BAND.left}
                  height={BAND.height}
                  rx={3}
                />
                {/* Inside the band, each token reads from itself and from those before it. */}
                {STREAMS.map((x, token) =>
                  edge(
                    `through${token}`,
                    tone(token),
                    down(x, attention - BAND.height / 2, attention + BAND.height / 2),
                  ),
                )}
                {STREAMS.slice(0, chosen).map((x, token) =>
                  edge(
                    `read${token}`,
                    "a",
                    `M${x} ${attention - BAND.height / 2}L${STREAMS[chosen]} ${attention + BAND.height / 2}`,
                  ),
                )}
              </g>
            ))}

            {STREAMS.map((x, token) => (
              <g key={token}>
                {[EMBEDDING, ...BLOCKS.map(({ mlp }) => mlp), UNEMBEDDING].map((y) => (
                  <rect
                    key={y}
                    className={styles.step}
                    data-tone={y === UNEMBEDDING ? after(token) : tone(token)}
                    x={x - UNIT}
                    y={y - UNIT}
                    width={UNIT * 2}
                    height={UNIT * 2}
                    rx={2}
                  />
                ))}
                {[-6, 0, 6].map((offset) => (
                  <circle
                    key={offset}
                    className={styles.speck}
                    cx={x}
                    cy={DOTS + offset}
                    r={1.3}
                  />
                ))}
              </g>
            ))}
          </>
        }
      >
        {TOKENS.map((token, index) => (
          <button
            key={index}
            type="button"
            className={styles.word}
            data-tone={index === chosen ? undefined : tone(index)}
            style={at(STREAMS[index], TOKEN)}
            aria-pressed={index === chosen}
            onClick={() => setChosen(index)}
          >
            {token}
          </button>
        ))}
        {TOKENS.map((_, index) => (
          <span
            key={index}
            className={styles.word}
            data-tone={after(index)}
            style={at(STREAMS[index], OUTPUT)}
          >
            {VOCAB[NEXT[index]]}
          </span>
        ))}

        {[
          ["embedding", EMBEDDING],
          ...BLOCKS.flatMap(({ attention, mlp }) => [
            ["attention", attention],
            ["MLP", mlp],
          ]),
          ["unembedding", UNEMBEDDING],
        ].map(([name, y]) => (
          <span
            key={y}
            className={styles.word}
            data-small=""
            data-align="end"
            style={at(LABELS, y as number)}
          >
            {name}
          </span>
        ))}
        {BLOCKS.map(({ top, bottom }, block) => (
          <span
            key={top}
            className={styles.word}
            data-small=""
            data-align="start"
            style={at(FRAME.right + 10, (top + bottom) / 2)}
          >
            block {block + 1}
          </span>
        ))}
      </Graph>
      <Hint>{hint}</Hint>
    </div>
  );
}
