"use client";

import { useState, type MouseEvent, type ReactNode } from "react";
import { DEFAULT_START, DOMAIN, VIEW, descend, fromView, loss, type Run } from "@/lib/landscape";

type Trace = Run & { id: number };

// Earlier runs stay on the plot, fading, so a few clicks compare basins.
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
 * The interactive half of the hero plot. The contour lines arrive as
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
    <figure className="w-full max-w-[34rem] overflow-hidden rounded-2xl lg:max-w-none border border-line bg-panel shadow-[0_1px_0_rgb(0_0_0/0.02),0_24px_48px_-32px_rgb(0_0_0/0.25)]">
      <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-2.5">
        <span className="eyebrow whitespace-nowrap">Loss surface</span>
        <span
          aria-live="polite"
          className="font-mono text-[0.6875rem] whitespace-nowrap text-muted tabular-nums"
        >
          <span className="sr-only">Last run: </span>
          Adam · {current.steps} steps · <span className="max-sm:sr-only">loss </span>
          {format(current.startLoss)} →{" "}
          <span className="text-accent">{format(current.endLoss)}</span>
        </span>
      </div>

      <div className="relative">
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
              <g key={trace.id} opacity={isCurrent ? 1 : Math.max(0.18, 0.5 - age * 0.12)}>
                <circle
                  cx={trace.start[0]}
                  cy={trace.start[1]}
                  r={3}
                  fill="var(--panel)"
                  stroke="var(--accent)"
                  strokeWidth={1.4}
                />
                <path
                  d={trace.d}
                  pathLength={1}
                  fill="none"
                  stroke="var(--accent)"
                  strokeWidth={isCurrent ? 2 : 1.4}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className={isCurrent ? "trace-path" : undefined}
                />
                <g className={isCurrent ? "trace-end" : undefined}>
                  {isCurrent ? (
                    <circle cx={trace.end[0]} cy={trace.end[1]} r={9} fill="var(--accent-soft)" />
                  ) : null}
                  <circle cx={trace.end[0]} cy={trace.end[1]} r={isCurrent ? 4 : 3} fill="var(--accent)" />
                </g>
              </g>
            );
          })}
        </svg>

        <span aria-hidden="true" className="pointer-events-none absolute bottom-2 right-3 font-serif text-sm italic text-muted">
          θ<sub className="font-sans not-italic">1</sub>
        </span>
        <span aria-hidden="true" className="pointer-events-none absolute left-3 top-2 font-serif text-sm italic text-muted">
          θ<sub className="font-sans not-italic">2</sub>
        </span>

        <button
          type="button"
          onClick={start}
          aria-label="Run the optimiser again from a new starting point"
          className="absolute inset-0 cursor-crosshair rounded-none focus-visible:shadow-[inset_0_0_0_2px_var(--accent)] focus-visible:outline-none"
        />
      </div>

      <figcaption className="border-t border-line px-4 py-2.5 text-xs text-muted">
        Tap or click the surface to drop in a new starting point.
      </figcaption>
    </figure>
  );
}
