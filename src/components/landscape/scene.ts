import { Group } from "three";
import type { Mesh, MeshBasicMaterial } from "three";
import { INK, OPTIMIZER_COLORS } from "@/lib/landscape-palette";
import { descend, randomStart, showcaseStart, type Optimizer, type Run, type Terrain } from "@/lib/terrain";
import { aged, createStage, fade, type Ball, type StageOptions, type Trail } from "./stage";

/*
 * The home page figure: a loss surface on the shared stage (stage.ts), which
 * Adam and SGD descend side by side from wherever the visitor drops them.
 */

/** Optimiser steps animated per second. */
const STEPS_PER_SECOND = 70;
/** Runs kept on the surface; older ones fade, then go. */
const KEEP = 3;
/** A new surface rises out of the old one over this long. */
const MORPH_SECONDS = 0.7;

export type RunProgress = Record<Optimizer, { step: number; loss: number; done: boolean }>;

export type LandscapeOptions = StageOptions & {
  /** Called as a run animates (at most once a frame). */
  onProgress: (progress: RunProgress, runs: Record<Optimizer, Run>) => void;
  /** Called once both optimisers in a run have settled. */
  onFinish: (runs: Record<Optimizer, Run>) => void;
};

type Trace = {
  group: Group;
  runs: Record<Optimizer, Run>;
  trails: Record<Optimizer, Trail>;
  balls: Record<Optimizer, Ball>;
  marker: Mesh;
  elapsed: number;
  done: boolean;
  /** Waiting for a new surface to finish rising before it starts. */
  held: boolean;
};

export type Landscape = {
  /** Drops both optimisers somewhere high up. */
  startRandom: () => void;
  /** Swaps in a new surface and starts a run on it. */
  setTerrain: (terrain: Terrain) => void;
  /** Turns the view by keyboard. */
  rotate: (azimuth: number, elevation: number) => void;
  dispose: () => void;
};

export function createLandscape(
  host: HTMLElement,
  initialTerrain: Terrain,
  { onProgress, onFinish, ...options }: LandscapeOptions,
): Landscape {
  const { reducedMotion } = options;
  let terrain = initialTerrain;

  const stage = createStage(host, terrain, options, {
    onFrame,
    onResize() {
      hover.scale.setScalar(stage.markerScale);
      restyle();
    },
    onTap: start,
    onHover: setHover,
  });

  // ── Runs ────────────────────────────────────────────────────────────────

  const traces: Trace[] = [];

  function addTrace(x: number, y: number, { held = false } = {}) {
    const runs = {
      adam: descend(terrain, "adam", x, y),
      sgd: descend(terrain, "sgd", x, y),
    };
    const group = new Group();
    const trails = {} as Trace["trails"];
    const balls = {} as Trace["balls"];
    (["sgd", "adam"] as Optimizer[]).forEach((optimizer) => {
      const color = OPTIMIZER_COLORS[optimizer];
      trails[optimizer] = stage.createTrail(stage.groundPath(runs[optimizer].points, 3), color);
      balls[optimizer] = stage.createBall(color);
      group.add(...trails[optimizer].objects, balls[optimizer].object);
    });

    const marker = stage.createRing(INK);
    stage.placeOnSurface(marker, x, y);
    group.add(marker);
    group.visible = !held;
    stage.scene.add(group);

    const trace: Trace = { group, runs, trails, balls, marker, elapsed: 0, done: false, held };
    traces.push(trace);
    while (traces.length > KEEP) disposeTrace(traces.shift()!);
    restyle();

    if (reducedMotion) advance(trace, Infinity);
    else advance(trace, 0);
    stage.invalidate();
    return trace;
  }

  function restyle() {
    traces.forEach((trace, i) => styleTrace(trace, traces.length - 1 - i));
  }

  function styleTrace({ trails, balls, marker }: Trace, age: number) {
    const recession = { age, layer: 10 * (KEEP - age) };
    (["sgd", "adam"] as Optimizer[]).forEach((optimizer, order) => {
      trails[optimizer].style(recession, order);
      balls[optimizer].style(recession);
    });
    (marker.material as MeshBasicMaterial).color.set(aged(INK, age));
    marker.renderOrder = recession.layer + 5;
    marker.scale.setScalar(stage.markerScale);
  }

  function disposeTrace({ group, trails, balls, marker }: Trace) {
    stage.scene.remove(group);
    for (const part of [...Object.values(trails), ...Object.values(balls)]) part.dispose();
    (marker.material as MeshBasicMaterial).dispose();
  }

  // Moves a run on by `seconds`: each optimiser's path is drawn up to where
  // it has reached and its ball glides there, between steps as well as on
  // them, so the motion is smooth at any frame rate.
  function advance(trace: Trace, seconds: number) {
    trace.elapsed += seconds;
    const position = trace.elapsed * STEPS_PER_SECOND;
    const progress = {} as RunProgress;
    let allDone = true;
    (["adam", "sgd"] as Optimizer[]).forEach((optimizer) => {
      const run = trace.runs[optimizer];
      trace.balls[optimizer].moveTo(trace.trails[optimizer].reach(position));
      const done = position >= run.steps;
      const step = Math.min(run.steps, Math.floor(position));
      progress[optimizer] = { step, loss: run.points[step * 3 + 2], done };
      if (!done) allDone = false;
    });
    onProgress(progress, trace.runs);
    if (allDone && !trace.done) {
      trace.done = true;
      onFinish(trace.runs);
    }
  }

  // ── Hover marker ────────────────────────────────────────────────────────

  const hover = stage.createRing(fade(INK, 0.25));
  hover.visible = false;
  hover.renderOrder = 100;
  stage.scene.add(hover);

  function setHover(hit: [number, number] | null) {
    const show = hit !== null && !morph;
    if (show) stage.placeOnSurface(hover, hit[0], hit[1]);
    if (show || hover.visible) {
      hover.visible = show;
      stage.invalidate();
    }
  }

  // ── New surfaces ────────────────────────────────────────────────────────

  let morph: { show: (t: number) => void; elapsed: number; trace: Trace } | null = null;

  function finishMorph() {
    if (!morph) return;
    const { show, trace } = morph;
    morph = null;
    show(1);
    trace.held = false;
    trace.group.visible = true;
  }

  // Drops the run that was waiting for the surface to rise.
  function dropHeld({ trace }: { trace: Trace }) {
    traces.splice(traces.indexOf(trace), 1);
    disposeTrace(trace);
  }

  function start(x: number, y: number) {
    // A click while a new surface is still rising lands on the finished one.
    if (morph) {
      const rising = morph;
      finishMorph();
      dropHeld(rising);
    }
    addTrace(x, y);
  }

  function onFrame(dt: number) {
    if (morph) {
      morph.elapsed += dt;
      const t = Math.min(1, morph.elapsed / MORPH_SECONDS);
      if (t >= 1) finishMorph();
      else morph.show(t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
      return true;
    }
    const current = traces[traces.length - 1];
    if (!current || current.done || current.held) return false;
    advance(current, dt);
    return !current.done;
  }

  stage.open();
  addTrace(...showcaseStart(terrain));

  return {
    startRandom: () => start(...randomStart(terrain)),
    setTerrain(next) {
      if (morph) {
        dropHeld(morph);
        morph = null;
      }
      while (traces.length) disposeTrace(traces.pop()!);
      setHover(null);
      terrain = next;
      const show = stage.setSurface(terrain);
      if (reducedMotion) {
        addTrace(...showcaseStart(terrain));
        return;
      }
      // The new ground rises out of the old; its run starts once it's up.
      const trace = addTrace(...showcaseStart(terrain), { held: true });
      morph = { show, elapsed: 0, trace };
      stage.invalidate();
    },
    rotate: stage.rotate,
    dispose() {
      while (traces.length) disposeTrace(traces.pop()!);
      (hover.material as MeshBasicMaterial).dispose();
      stage.dispose();
    },
  };
}
