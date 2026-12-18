"use client";

import { useRef, type PointerEvent, type ReactNode } from "react";
import { Graph, placer } from "../../backpropagation/_figures/graph";
import styles from "./figures.module.css";

/** Whether the reader has asked for less motion; read when something moves. */
export const prefersReducedMotion = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** A straight map from one range to another: `scale(0, 1, 20, 400)(0.5)`. */
export function scale(from: number, to: number, start: number, end: number) {
  return (value: number) => start + ((value - from) / (to - from)) * (end - start);
}

/**
 * A position on a drawing, rounded: the server and the browser can disagree
 * about the last digits of a sine, and their markup has to match.
 */
export const round = (value: number) => Math.round(value * 100) / 100;

/** A scale onto a drawing. */
export function position(from: number, to: number, start: number, end: number) {
  const map = scale(from, to, start, end);
  return (value: number) => round(map(value));
}

/** An SVG path through the points of a function, sampled evenly. */
export function curve(
  from: number,
  to: number,
  samples: number,
  point: (at: number) => readonly [number, number],
) {
  let d = "";
  for (let i = 0; i <= samples; i++) {
    const [x, y] = point(from + ((to - from) * i) / samples);
    d += `${i === 0 ? "M" : "L"}${x} ${y}`;
  }
  return d;
}

/**
 * A Graph with a slider along its horizontal axis. Dragging anywhere over the
 * drawing moves it, so a finger needn't cover the handle, and the arrow keys
 * do too. `value` counts whole steps from `start` (0) to `end` (`max`).
 */
export function Scrub({
  width,
  height,
  start,
  end,
  axis,
  max,
  value,
  onChange,
  label,
  valueText,
  lines,
  handle,
  children,
}: {
  width: number;
  height: number;
  // Where the axis begins and ends, and its height, in the drawing's units.
  start: number;
  end: number;
  axis: number;
  max: number;
  value: number;
  onChange: (value: number) => void;
  label: string;
  valueText: string;
  lines: ReactNode;
  // Rendered right after the input, so that it can show the input's focus.
  handle: ReactNode;
  children?: ReactNode;
}) {
  const at = placer(width, height);
  // Where a finger came down, until it is clear that it isn't scrolling.
  const down = useRef<{ x: number; y: number } | null>(null);

  function follow(event: PointerEvent<HTMLDivElement>) {
    const box = event.currentTarget.getBoundingClientRect();
    const x = ((event.clientX - box.left) / box.width) * width;
    const next = Math.round(scale(start, end, 0, max)(x));
    onChange(Math.min(max, Math.max(0, next)));
  }

  return (
    <div
      className={styles.scrub}
      style={{ maxWidth: `${width}px` }}
      onPointerDown={(event) => {
        if (event.button !== 0) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        // A finger may be starting to scroll the page: wait for it to move
        // sideways, or to lift where it landed.
        down.current =
          event.pointerType === "touch" ? { x: event.clientX, y: event.clientY } : null;
        if (!down.current) follow(event);
      }}
      onPointerMove={(event) => {
        if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
        if (down.current) {
          const across = Math.abs(event.clientX - down.current.x);
          if (across < 4 || across < Math.abs(event.clientY - down.current.y)) return;
          down.current = null;
        }
        follow(event);
      }}
      onPointerUp={(event) => {
        if (event.currentTarget.hasPointerCapture(event.pointerId)) follow(event);
      }}
    >
      <Graph width={width} height={height} lines={lines}>
        <input
          type="range"
          min={0}
          max={max}
          value={value}
          onChange={(event) => onChange(Number(event.target.value))}
          aria-label={label}
          aria-valuetext={valueText}
          style={{ ...at(start, axis), width: `${((end - start) / width) * 100}%` }}
        />
        {handle}
        {children}
      </Graph>
    </div>
  );
}
