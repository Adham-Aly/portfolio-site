"use client";

import {
  useEffect,
  useEffectEvent,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
  type RefObject,
} from "react";
import type { StageOptions } from "./stage";

export type Status = "loading" | "ready" | "unsupported";

/** What every scene can do, whatever it draws on its stage. */
type Scene = { rotate: (azimuth: number, elevation: number) => void; dispose: () => void };

/**
 * Where a scene is shown: its canvas, which turns by dragging and with the
 * arrow keys, and the names of its axes. The three.js scene is loaded after
 * the page, so it never holds up the first paint. Where it can't run (no
 * WebGL, or only a software renderer), a still drawing stands in.
 */
export function StageView<S extends Scene>({
  sceneRef,
  load,
  whenNear = false,
  onStatus,
  onEnter,
  label,
  describedBy,
  axes,
  still,
  className = "aspect-[8/7]",
}: {
  /** Holds the scene for as long as it is shown. */
  sceneRef: RefObject<S | null>;
  /** Fetches the scene's code, and returns what creates it. */
  load: () => Promise<(host: HTMLElement, options: StageOptions) => S>;
  /** Waits to load until the figure is about to be scrolled to. */
  whenNear?: boolean;
  onStatus?: (status: Status) => void;
  /** Enter or Space was pressed on the drawing. */
  onEnter?: () => void;
  label: string;
  describedBy?: string;
  axes: { theta1: ReactNode; theta2: ReactNode; loss: ReactNode };
  still: ReactNode;
  /** Sets the shape of the stage. */
  className?: string;
}) {
  const hostRef = useRef<HTMLDivElement>(null);
  const theta1Ref = useRef<HTMLSpanElement>(null);
  const theta2Ref = useRef<HTMLSpanElement>(null);
  const lossRef = useRef<HTMLSpanElement>(null);
  const [status, setStatus] = useState<Status>("loading");

  const loadScene = useEffectEvent(load);
  const settle = useEffectEvent((next: Status) => {
    setStatus(next);
    onStatus?.(next);
  });

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let disposed = false;
    const labels = { theta1: theta1Ref.current, theta2: theta2Ref.current, loss: lossRef.current };
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const onLabels: StageOptions["onLabels"] = (positions) => {
      for (const key of ["theta1", "theta2", "loss"] as const) {
        const node = labels[key];
        const position = positions[key];
        if (!node) continue;
        node.style.visibility = position ? "visible" : "hidden";
        if (position) {
          node.style.transform = `translate(${position.x}px, ${position.y}px) translate(-50%, -50%)`;
        }
      }
    };

    const start = () =>
      loadScene()
        .then((create) => {
          if (disposed) return;
          try {
            sceneRef.current = create(host, { reducedMotion, onLabels });
            settle("ready");
          } catch {
            // No WebGL (disabled, blocklisted GPU, software only, or a very
            // old browser).
            settle("unsupported");
          }
        })
        .catch(() => {
          if (!disposed) settle("unsupported");
        });

    let near: IntersectionObserver | null = null;
    if (whenNear) {
      near = new IntersectionObserver(
        ([entry]) => {
          if (!entry.isIntersecting) return;
          near?.disconnect();
          start();
        },
        { rootMargin: "100% 0px" },
      );
      near.observe(host);
    } else start();

    return () => {
      disposed = true;
      near?.disconnect();
      sceneRef.current?.dispose();
      sceneRef.current = null;
    };
  }, [sceneRef, whenNear]);

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const scene = sceneRef.current;
    if (!scene) return;
    const moves: Record<string, [number, number]> = {
      ArrowLeft: [0.12, 0],
      ArrowRight: [-0.12, 0],
      ArrowUp: [0, 0.08],
      ArrowDown: [0, -0.08],
    };
    if (onEnter && (event.key === "Enter" || event.key === " ")) {
      event.preventDefault();
      onEnter();
    } else if (event.key in moves) {
      event.preventDefault();
      scene.rotate(...moves[event.key]);
    }
  }

  return (
    <div className={`relative ${className}`}>
      <div
        ref={hostRef}
        role="application"
        aria-roledescription="interactive figure"
        aria-label={label}
        aria-describedby={describedBy}
        tabIndex={status === "ready" ? 0 : -1}
        onKeyDown={onKeyDown}
        className={`absolute inset-0 touch-pan-y transition-opacity duration-700 select-none motion-reduce:transition-none focus-visible:outline-offset-4 ${
          status === "ready" ? "opacity-100" : "opacity-0"
        }`}
      />

      <span ref={theta1Ref} aria-hidden="true" className="axis-label">
        {axes.theta1}
      </span>
      <span ref={theta2Ref} aria-hidden="true" className="axis-label">
        {axes.theta2}
      </span>
      <span ref={lossRef} aria-hidden="true" className="axis-label">
        {axes.loss}
      </span>

      {status === "unsupported" ? (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 px-2">
          {still}
          <p className="text-center text-[0.9375rem] text-muted italic">
            A still drawing: the live figure needs WebGL, which this browser has turned off.
          </p>
        </div>
      ) : null}
    </div>
  );
}
