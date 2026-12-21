"use client";

import { useState, type ReactNode } from "react";
import graph from "../../backpropagation/_figures/figures.module.css";
import { Swap } from "../../backpropagation/_figures/graph";
import styles from "./figures.module.css";

/**
 * A listing with a row of formulas above it. Choosing a formula shows it,
 * and brings forward the lines of the listing that compute it.
 */
export function ListingMap<Key extends string>({
  group,
  picks,
  formulas,
  lines,
  marks,
}: {
  // What the row of choices is, for assistive technology.
  group: string;
  picks: Record<Key, ReactNode>;
  formulas: Record<Key, ReactNode>;
  lines: ReactNode[];
  // The lines (counted from 0) that compute each formula.
  marks: Record<Key, number[]>;
}) {
  const keys = Object.keys(picks) as Key[];
  const [chosen, setChosen] = useState(keys[0]);
  const lit = new Set(marks[chosen]);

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
            className={graph.pick}
            aria-pressed={key === chosen}
            onClick={() => setChosen(key)}
          >
            {picks[key]}
          </button>
        ))}
      </div>

      <Swap current={chosen} items={formulas} className="mt-5" />

      <pre className={`code ${styles.listing}`}>
        <code>
          {lines.map((line, i) => (
            <span key={i} className={styles.line} data-lit={lit.has(i) ? "" : undefined}>
              {/* An empty line still takes up a line. */}
              {line === "" ? " " : line}
            </span>
          ))}
        </code>
      </pre>
    </div>
  );
}
