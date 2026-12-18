"use client";

import { useMemo, useRef, useState } from "react";
import { blockDiagram } from "@/lib/block-diagram";
import { createTerrain, showcaseStart, type Optimizer, type Run } from "@/lib/terrain";
import { DiagramSvg } from "./diagram-svg";
import type { Landscape as Scene } from "./scene";
import type { StageOptions } from "./stage";
import { StageView, type Status } from "./stage-view";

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

/**
 * The home page figure: Adam and SGD descending a loss surface that is
 * generated afresh on every visit.
 */
export function Landscape() {
  const sceneRef = useRef<Scene | null>(null);
  const adamRef = useRef<HTMLElement>(null);
  const sgdRef = useRef<HTMLElement>(null);
  const [status, setStatus] = useState<Status>("loading");
  // Announced to screen readers when a run settles.
  const [summary, setSummary] = useState("");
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

  async function load() {
    const { createLandscape } = await import("./scene");
    return (host: HTMLElement, options: StageOptions) =>
      createLandscape(host, createTerrain(newSeed()), {
        ...options,
        onProgress(progress, runs) {
          const readouts = { adam: adamRef.current, sgd: sgdRef.current };
          for (const { key } of OPTIMIZERS) {
            const node = readouts[key];
            if (node) {
              node.textContent = describe(progress[key].step, runs[key].startLoss, progress[key].loss);
            }
          }
        },
        onFinish: (runs) => setSummary(summarise(runs)),
      });
  }

  function onStatus(next: Status) {
    setStatus(next);
    if (next === "unsupported") setStillSeed(newSeed());
  }

  function newSurface() {
    if (status === "unsupported") setStillSeed(newSeed());
    else sceneRef.current?.setTerrain(createTerrain(newSeed()));
  }

  return (
    <figure className="landscape">
      <StageView
        sceneRef={sceneRef}
        load={load}
        onStatus={onStatus}
        onEnter={() => sceneRef.current?.startRandom()}
        label="A randomly generated loss surface with Adam and SGD descending it. Press Enter to drop both optimisers somewhere new, or the arrow keys to turn it."
        axes={{
          theta1: (
            <>
              θ<sub>1</sub>
            </>
          ),
          theta2: (
            <>
              θ<sub>2</sub>
            </>
          ),
          loss: "loss",
        }}
        still={
          still ? (
            <DiagramSvg
              diagram={still}
              title="A randomly generated loss surface with the paths Adam and SGD take down it"
              className="h-auto max-h-[72%] w-auto max-w-[92%] lg:max-h-[85%]"
            />
          ) : null
        }
        className="aspect-[5/4] max-lg:mx-auto max-lg:w-[min(100%,30rem,max(18rem,70svh))] lg:aspect-[8/7]"
      />

      <figcaption className="text-[0.8125rem] leading-normal text-muted min-[24rem]:max-lg:flex min-[24rem]:max-lg:items-end min-[24rem]:max-lg:justify-between lg:mx-auto lg:mt-1 lg:w-60 lg:max-w-full">
        <dl className="grid grid-cols-[auto_1fr] items-baseline gap-x-2.5">
          {OPTIMIZERS.map(({ key, name }) => (
            <div key={key} className="contents">
              <dt className="flex items-baseline gap-2 text-foreground">
                <span aria-hidden="true" className={`legend-swatch legend-${key}`} />
                {name}
              </dt>
              <dd ref={key === "adam" ? adamRef : sgdRef} className="readout whitespace-nowrap">
                {still
                  ? describe(still.runs[key].steps, still.runs[key].startLoss, still.runs[key].endLoss)
                  : " "}
              </dd>
            </div>
          ))}
        </dl>
        <button
          type="button"
          onClick={newSurface}
          disabled={status === "loading"}
          className="control lg:mt-1.5"
        >
          New surface
        </button>
        <p aria-live="polite" className="sr-only">
          {still ? summarise(still.runs) : summary}
        </p>
      </figcaption>
    </figure>
  );
}
