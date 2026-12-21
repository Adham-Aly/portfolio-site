import type { ReactNode } from "react";
import { dedent, highlightLines } from "@/components/code";
import { Tex } from "@/components/math";
import { backwardBare } from "../_code/source";
import { BatchGradient } from "./batch-gradient";
import styles from "./figures.module.css";
import { ListingMap } from "./listing-map";
import { Patience } from "./patience";
import { RowsColumns } from "./rows-columns";

// The figures are interactive, so they run in the browser, but all of their
// mathematics is typeset, and their code highlighted, here on the server and
// handed to them ready-made.

function Figure({ label, children }: { label: string; children: ReactNode }) {
  return (
    <figure aria-label={label} className="text-[1rem] leading-normal">
      {children}
    </figure>
  );
}

const a = (code: string) => <span className="term-a">{code}</span>;

/** The forward pass reads a row of a weight matrix, the backward pass a column. */
export function RowsAndColumns() {
  return (
    <Figure label="The weights between two layers as a matrix: the forward pass reads a row of it, and the backward pass a column">
      <RowsColumns
        names={{ forward: "Forward pass", backward: "Backward pass" }}
        readouts={{
          forward: (
            <code className={styles.snippet}>
              sum += {a("currLayerWeights[i][j]")}
              <span className={styles.rest}> * {a("previousLayerActivations[j]")};</span>
            </code>
          ),
          backward: (
            <code className={styles.snippet}>
              aBar[j] += {a("zBar[i + 1][k]")}
              <span className={styles.rest}> * {a("net.weightsMatrices[i + 1][k][j]")};</span>
            </code>
          ),
        }}
        hint="Each dot in the matrix is one of the weights."
      />
    </Figure>
  );
}

const ADJOINTS = ["aOut", "z", "a", "b", "w"] as const;
type Adjoint = (typeof ADJOINTS)[number];

/** Each adjoint formula, and where it is computed, as text a line must contain. */
const FORMULAS: Record<Adjoint, { of: string; from: string; lines: string[] }> = {
  aOut: { of: "\\bar{a}^L_j", from: "a^L_j - y_j", lines: ["aBar[j] = saved.a[i][j] - y[j];"] },
  z: {
    of: "\\bar{z}^l_j",
    from: "\\bar{a}^l_j\\,\\sigma'(z^l_j)",
    lines: ["zBar[i][j] = aBar[j] * sigmoidPrime"],
  },
  a: {
    of: "\\bar{a}^l_j",
    from: "\\sum_k \\bar{z}^{l+1}_k\\,w^{l+1}_{kj}",
    lines: ["aBar[j] = 0;", "for (int k = 0; k < net.sizes[i + 1]", "aBar[j] += zBar[i + 1][k]"],
  },
  b: { of: "\\bar{b}^l_j", from: "\\bar{z}^l_j", lines: ["gradients.bAdjoint[i][j] = zBar[i][j];"] },
  w: {
    of: "\\bar{w}^l_{jk}",
    from: "\\bar{z}^l_j\\,a^{l-1}_k",
    lines: ["for (int k = 0; k < net.sizes[i - 1]", "gradients.wAdjoint[i][j][k] = "],
  },
};

/** The line a loop opened on closes with the next line indented as far. */
function closing(source: string[], open: number) {
  const indent = source[open].match(/^ */)![0];
  return source.findIndex((line, i) => i > open && line === `${indent}}`);
}

function each<Value>(render: (key: Adjoint) => Value) {
  return Object.fromEntries(ADJOINTS.map((key) => [key, render(key)])) as Record<Adjoint, Value>;
}

/** backwardPass whole, and the lines that compute each of the five adjoints. */
export function BackwardPassMap() {
  const source = dedent(backwardBare).split("\n");
  const marks = each((key) => {
    const found = FORMULAS[key].lines.map((text) => {
      const index = source.findIndex((line) => line.includes(text));
      if (index === -1) throw new Error(`backwardPass has no line with "${text}"`);
      return index;
    });
    // A loop is marked down to its closing brace.
    return found.flatMap((index) =>
      source[index].trimStart().startsWith("for ")
        ? Array.from({ length: closing(source, index) - index + 1 }, (_, i) => index + i)
        : [index],
    );
  });
  return (
    <Figure label="The backward pass in code, and the line or lines that compute each of the five adjoint formulas">
      <ListingMap
        group="Adjoint"
        picks={each((key) => (
          <Tex tex={FORMULAS[key].of} />
        ))}
        formulas={each((key) => (
          <Tex display tex={`${FORMULAS[key].of} = \\htmlClass{term-a}{${FORMULAS[key].from}}`} />
        ))}
        lines={highlightLines(backwardBare)}
        marks={each((key) => [...new Set(marks[key])])}
      />
    </Figure>
  );
}

/** A batch's gradient as the sum of its examples' gradients, and the step. */
export function MiniBatchStep() {
  return (
    <Figure label="Mini-batch gradient descent on a model with two parameters: each example's gradient is added onto the batch's, and the step goes the other way">
      <BatchGradient
        formula={
          <Tex
            display
            tex={String.raw`\theta \leftarrow \theta - \htmlClass{term-b}{\frac{\eta}{|\mathcal{B}|}}\,\htmlClass{term-a}{\sum_{i \in \mathcal{B}} \nabla L_i(\theta)}`}
          />
        }
        hint="Each thin arrow is one example’s gradient, and each dot below is an example."
      />
    </Figure>
  );
}

/** The last epochs of the real training run, and the early stopping that ends it. */
export function EarlyStopping() {
  return (
    <Figure label="The validation loss over the last forty epochs of a real training run, and the early stopping that ends it">
      <Patience hint="Drag through the last 40 epochs of the run." />
    </Figure>
  );
}
