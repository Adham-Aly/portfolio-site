"use client";

import { useState, type MouseEvent, type ReactNode } from "react";
import { DEFAULT_START, DOMAIN, VIEW, descend, fromView, loss, type Run } from "@/lib/landscape";

type Trace = Run & { id: number };

// Earlier runs stay on the plot, fainter, so a few clicks compare basins.
const KEEP = 4;

// Two decimals, never "-0.00": the minimum is 0 up to floating-point noise.
const format = (value: number) => Math.max(0, value).toFixed(2);

// A random start somewhere up on the rim, away from the basins.
function randomStart(): [number, number] {
  let best: [number, number] = DEFAULT_START;
  let bestLoss = -Infinity;
  for (let i = 0; i < 8; i++) {
    const x = DOMAIN.x0 + 0.1 + Math.random() * (DOMAIN.x1 - DOMAIN.x0 - 0.2);
    const y = DOMAIN.y0 + 0.1 + Math.random() * (DOMAIN.y1 - DOMAIN.y0 - 0.2);
    const value = loss(x, y);
    if (value > bestLoss) {
      best = [x, y];
      bestLoss = value;
    }
  }
  return best;
}

/**
 * The interactive half of the home page plot. The contour lines arrive as
 * server-rendered children; this draws the optimiser's paths over them and
 * starts a new run wherever the visitor clicks (or at random from the
 * keyboard).
 */
export function OptimizerPlot({ children }: { children: ReactNode }) {
  const [traces, setTraces] = useState<Trace[]>(() => [{ id: 0, ...descend(...DEFAULT_START) }]);
  const current = traces[traces.length - 1];

  function start(event: MouseEvent<HTMLButtonElement>) {
    let point: [number, number];
    // detail is 0 for keyboard activation (Enter/Space): no pointer position.
    if (event.detail === 0) {
      point = randomStart();
    } else {
      const rect = event.currentTarget.getBoundingClientRect();
      point = fromView(
        ((event.clientX - rect.left) / rect.width) * VIEW.width,
        ((event.clientY - rect.top) / rect.height) * VIEW.height,
      );
    }
    setTraces((previous) => [
      ...previous.slice(-(KEEP - 1)),
      { id: previous[previous.length - 1].id + 1, ...descend(...point) },
    ]);
  }

  return (
    <figure className="full columns">
      <div className="full relative pb-7 pl-7">
        {/* The plot area, with a left and bottom spine like a despined
            matplotlib axis. */}
        <div className="relative border-b border-l border-line-strong">
          <svg
            aria-hidden="true"
            viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
            className="block h-auto w-full"
          >
            {children}

            {traces.map((trace, i) => {
              const isCurrent = i === traces.length - 1;
              const age = traces.length - 1 - i;
              return (
                <g key={trace.id} opacity={isCurrent ? 1 : Math.max(0.2, 0.45 - age * 0.1)}>
                  <path
                    d={trace.d}
                    pathLength={1}
                    fill="none"
                    stroke="var(--path)"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className={isCurrent ? "trace-line trace-path" : "trace-line"}
                  />
                  <circle
                    cx={trace.start[0]}
                    cy={trace.start[1]}
                    r={3.2}
                    fill="var(--paper)"
                    stroke="var(--path)"
                    className="trace-start"
                  />
                  <circle
                    cx={trace.end[0]}
                    cy={trace.end[1]}
                    r={3.6}
                    fill="var(--path)"
                    className={isCurrent ? "trace-stop trace-end" : "trace-stop"}
                  />
                </g>
              );
            })}
          </svg>

          <button
            type="button"
            onClick={start}
            aria-label="Start a new optimiser run"
            className="absolute inset-0 cursor-crosshair focus-visible:outline-offset-4"
          />
        </div>

        <span
          aria-hidden="true"
          className="absolute top-0 left-0 text-[0.9375rem] text-muted italic"
        >
          θ<sub className="text-[0.7em] not-italic">2</sub>
        </span>
        <span
          aria-hidden="true"
          className="absolute right-0 bottom-0 text-[0.9375rem] text-muted italic"
        >
          θ<sub className="text-[0.7em] not-italic">1</sub>
        </span>
      </div>

      <figcaption className="mt-3 pl-7 text-[0.9375rem] leading-normal text-muted">
        <span aria-live="polite">
          Adam on a toy loss surface: {current.steps} steps, loss {format(current.startLoss)}{" "}
          → {format(current.endLoss)}.
        </span>{" "}
        Click anywhere on it to start another run.
      </figcaption>
    </figure>
  );
}
