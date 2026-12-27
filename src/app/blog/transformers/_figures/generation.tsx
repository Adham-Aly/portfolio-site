"use client";

import { useState } from "react";
import styles from "./figures.module.css";
import { NEXT, TOKENS, VOCAB } from "./model";

/** What the model predicts next, round after round, until it stops. */
const PREDICTED = [VOCAB[NEXT[TOKENS.length - 1]], "."];

/**
 * Generating text: the input, in the colour of what a prediction is made
 * from, and the token predicted to come after it, in ink. Each round, that
 * token joins the input, until the model predicts the end of the sequence.
 */
export function Generation({
  labels,
}: {
  labels: { next: string; restart: string; end: string };
}) {
  const [round, setRound] = useState(0);
  const text = [...TOKENS, ...PREDICTED.slice(0, round)];
  const ended = round === PREDICTED.length;

  return (
    <div>
      <p
        className="flex min-h-[1.6em] flex-wrap items-baseline justify-center gap-x-[0.5em] gap-y-1 text-[1.125rem]"
        aria-live="polite"
      >
        {text.map((token, index) => (
          <span key={index} className="term-a">
            {token}
          </span>
        ))}
        <svg
          className="mx-[0.2em] self-center"
          width="30"
          height="12"
          viewBox="0 0 30 12"
          aria-hidden="true"
        >
          <path className={styles.vector} d="M1 6H28M23 1.5L28 6L23 10.5" />
        </svg>
        {ended ? (
          <span key={round} className={`${styles.fresh} ${styles.ending} text-foreground`}>
            {labels.end}
          </span>
        ) : (
          <span key={round} className={`${styles.fresh} text-foreground`}>
            {PREDICTED[round]}
          </span>
        )}
      </p>
      <p className="mt-5 text-center">
        <button
          type="button"
          className="control"
          onClick={() => setRound(ended ? 0 : round + 1)}
        >
          {ended ? labels.restart : labels.next}
        </button>
      </p>
    </div>
  );
}
