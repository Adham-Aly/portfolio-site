"use client";

import { useState, type ReactNode } from "react";
import { Graph, placer } from "../../backpropagation/_figures/graph";
import styles from "./figures.module.css";
import { SENTENCE, SENTENCE_ATTENTION } from "./model";
import { Hint } from "./parts";

const W = 420;
const FIRST = 42;
const STRIDE = 48;
const x = (token: number) => FIRST + token * STRIDE;

// The room that the arcs of one head take up, on its side of the words.
const ROOM = 68;
const GAP = 14;
const TITLE = 18;

/**
 * How much the token at `from` attends to the one at `to`: an arc between
 * them, or a loop where it attends to itself. `side` is -1 above the words
 * and 1 below them.
 */
function arc(from: number, to: number, base: number, side: number) {
  if (from === to) {
    const reach = base + side * 26;
    return `M${x(from) - 5} ${base}C${x(from) - 17} ${reach} ${x(from) + 17} ${reach} ${x(from) + 5} ${base}`;
  }
  const reach = base + side * Math.min(ROOM + 4, 14 + 0.21 * (x(from) - x(to)));
  return `M${x(from)} ${base}C${x(from)} ${reach} ${x(to)} ${reach} ${x(to)} ${base}`;
}

/**
 * A sentence, and how much each of its tokens attends to the tokens up to
 * it. With two heads, the first draws its arcs above the words and the
 * second below them: the same tokens, related in two different ways.
 */
export function Relations({
  heads,
  titles,
  hint,
}: {
  heads: 1 | 2;
  // What to call each head, when there are two.
  titles?: [string, string];
  hint: ReactNode;
}) {
  const [chosen, setChosen] = useState(SENTENCE.length - 1);
  const top = titles ? TITLE : 0;
  const words = top + ROOM + GAP;
  const height = words + (heads === 2 ? GAP + ROOM + top : 16);
  const at = placer(W, height);

  return (
    <div>
      <Graph
        width={W}
        height={height}
        lines={SENTENCE_ATTENTION.slice(0, heads).map((attention, head) =>
          attention.map((weights, from) =>
            weights.map((weight, to) => {
              const on = from === chosen && weight >= 0.015;
              return (
                <path
                  key={`${head} ${from} ${to}`}
                  className={styles.arc}
                  data-tone={head === 1 ? "b" : undefined}
                  d={arc(from, to, words + (head === 0 ? -GAP : GAP), head === 0 ? -1 : 1)}
                  style={{
                    strokeWidth: on ? 0.7 + 5.5 * weight : 0,
                    opacity: on ? Math.min(1, 0.4 + weight) : 0,
                  }}
                />
              );
            }),
          ),
        )}
      >
        {SENTENCE.map((token, index) => (
          <button
            key={index}
            type="button"
            className={styles.word}
            data-tone={index > chosen ? "off" : undefined}
            style={at(x(index), words)}
            aria-pressed={index === chosen}
            onClick={() => setChosen(index)}
          >
            {token}
          </button>
        ))}
        {titles?.slice(0, heads).map((title, head) => (
          <span
            key={head}
            className={styles.word}
            data-small=""
            data-tone={head === 0 ? "a" : "b"}
            style={at(W / 2, head === 0 ? 8 : height - 8)}
          >
            {title}
          </span>
        ))}
      </Graph>
      <Hint>{hint}</Hint>
    </div>
  );
}
