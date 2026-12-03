"use client";

import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { DieIcon } from "@/components/pixel-icons";
import { blockDiagram } from "@/lib/block-diagram";
import { createTerrain, showcaseStart, type Optimizer, type Run } from "@/lib/terrain";
import { DiagramSvg } from "./diagram-svg";
import type { Landscape as Scene, LandscapeCallbacks, RunProgress } from "./scene";

const OPTIMIZERS: { key: Optimizer; name: string }[] = [
  { key: "adam", name: "Adam" },
  { key: "sgd", name: "SGD" },
];

// Two decimals, never "-0.00".
const format = (value: number) => Math.max(0, value).toFixed(2);

const newSeed = () => crypto.getRandomValues(new Uint32Array(1))[0];

const describe = (step: number, startLoss: number, loss: number) =>
  `${step} ${step === 1 ? "step" : "steps"}, loss ${format(startLoss)} → ${format(loss)}`;

const summarise = (runs: Record<Optimizer, Run>) =>
  OPTIMIZERS.map(
    ({ key, name }) => `${name}: ${describe(runs[key].steps, runs[key].startLoss, runs[key].endLoss)}.`,
  ).join(" ");

type Status = "loading" | "ready" | "unsupported";

/**
 * The home page figure: Adam and SGD descending a loss surface that is
 * generated afresh on every visit. The three.js scene is loaded after the
 * page, so it never holds up the first paint. Where it can't run (no WebGL,
 * or only a software renderer), a still drawing of a surface stands in.
 */
export function Landscape() {
  const hostRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<Scene | null>(null);
  const theta1Ref = useRef<HTMLSpanElement>(null);
  const theta2Ref = useRef<HTMLSpanElement>(null);
  const lossRef = useRef<HTMLSpanElement>(null);
  const adamRef = useRef<HTMLElement>(null);
  const sgdRef = useRef<HTMLElement>(null);
  const [status, setStatus] = useState<Status>("loading");
  // Announced to screen readers when a run settles.
  const [summary, setSummary] = useState("");
  // The face on the "New surface" button's die; rolled with every surface.
  const [face, setFace] = useState(5);
  // The surface for the still drawing, when the live figure can't run.
  const [stillSeed, setStillSeed] = useState<number | null>(null);
  const still = useMemo(
    () => {
      if (stillSeed === null) return null;
      const terrain = createTerrain(stillSeed);
      return blockDiagram(terrain, { start: showcaseStart(terrain) });
    },
    [stillSeed],
  );

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let disposed = false;
    const labels = { theta1: theta1Ref.current, theta2: theta2Ref.current, loss: lossRef.current };
    const readouts = { adam: adamRef.current, sgd: sgdRef.current };

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const onProgress = (progress: RunProgress, runs: Record<Optimizer, Run>) => {
      for (const { key } of OPTIMIZERS) {
        const node = readouts[key];
        if (node) {
          node.textContent = describe(progress[key].step, runs[key].startLoss, progress[key].loss);
        }
      }
    };

    const onFinish = (runs: Record<Optimizer, Run>) => setSummary(summarise(runs));

    const fallBack = () => {
      setStatus("unsupported");
      setStillSeed(newSeed());
    };

    const onLabels: LandscapeCallbacks["onLabels"] = (positions) => {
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

    import("./scene")
      .then(({ createLandscape }) => {
        if (disposed) return;
        try {
          sceneRef.current = createLandscape(
            host,
            createTerrain(newSeed()),
            { onProgress, onFinish, onLabels },
            { reducedMotion },
          );
          setStatus("ready");
        } catch {
          // No WebGL (disabled, blocklisted GPU, software only, or a very
          // old browser).
          fallBack();
        }
      })
      .catch(() => {
        if (!disposed) fallBack();
      });

    return () => {
      disposed = true;
      sceneRef.current?.dispose();
      sceneRef.current = null;
    };
  }, []);

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const scene = sceneRef.current;
    if (!scene) return;
    const moves: Record<string, [number, number]> = {
      ArrowLeft: [0.12, 0],
      ArrowRight: [-0.12, 0],
      ArrowUp: [0, 0.08],
      ArrowDown: [0, -0.08],
    };
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      scene.startRandom();
    } else if (event.key in moves) {
      event.preventDefault();
      scene.rotate(...moves[event.key]);
    }
  }

  function newSurface() {
    // Roll the die to a different face.
    setFace((current) => 1 + ((current + Math.floor(Math.random() * 5)) % 6));
    if (status === "unsupported") setStillSeed(newSeed());
    else sceneRef.current?.setTerrain(createTerrain(newSeed()));
  }

  return (
    <figure className="landscape">
      <div className="relative aspect-[5/4] sm:aspect-[16/10]">
        <div
          ref={hostRef}
          role="application"
          aria-roledescription="interactive figure"
          aria-label="A randomly generated loss surface with Adam and SGD descending it"
          aria-describedby="landscape-help"
          tabIndex={status === "ready" ? 0 : -1}
          onKeyDown={onKeyDown}
          className={`absolute inset-0 touch-pan-y transition-opacity duration-700 select-none motion-reduce:transition-none focus-visible:outline-offset-4 ${
            status === "ready" ? "opacity-100" : "opacity-0"
          }`}
        />

        <span ref={theta1Ref} aria-hidden="true" className="axis-label">
          θ<sub>1</sub>
        </span>
        <span ref={theta2Ref} aria-hidden="true" className="axis-label">
          θ<sub>2</sub>
        </span>
        <span ref={lossRef} aria-hidden="true" className="axis-label">
          loss
        </span>

        {status === "unsupported" ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 px-2">
            {still ? (
              <DiagramSvg
                diagram={still}
                title="A randomly generated loss surface with the paths Adam and SGD take down it"
                className="h-auto max-h-[85%] w-auto max-w-[92%]"
              />
            ) : null}
            <p className="text-center text-[0.9375rem] text-muted italic">
              A still drawing: the live figure needs WebGL, which this browser has turned off.
            </p>
          </div>
        ) : null}
      </div>

      <figcaption className="mt-4 grid gap-x-10 gap-y-3 text-[0.9375rem] leading-normal text-muted lg:grid-cols-[minmax(0,36rem)_14.5rem] lg:gap-x-14">
        <dl className="grid content-start grid-cols-[auto_1fr] items-baseline gap-x-4 gap-y-0.5">
          {OPTIMIZERS.map(({ key, name }) => (
            <div key={key} className="contents">
              <dt className="flex items-baseline gap-2 text-foreground">
                <span aria-hidden="true" className={`legend-swatch legend-${key}`} />
                {name}
              </dt>
              <dd ref={key === "adam" ? adamRef : sgdRef} className="readout">
                {still
                  ? describe(still.runs[key].steps, still.runs[key].startLoss, still.runs[key].endLoss)
                  : " "}
              </dd>
            </div>
          ))}
        </dl>
        <div className="max-w-[36rem]">
          <p id="landscape-help" className="text-pretty">
            A new surface every visit. Click anywhere on it to drop both optimisers there; drag to
            turn it.
          </p>
          <button
            type="button"
            onClick={newSurface}
            disabled={status === "loading"}
            className="pixel-button mt-4"
          >
            <DieIcon face={face} />
            New surface
          </button>
        </div>
        <p aria-live="polite" className="sr-only">
          {still ? summarise(still.runs) : summary}
        </p>
      </figcaption>
    </figure>
  );
}
