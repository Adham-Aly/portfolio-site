import { CircleGeometry, Group, Mesh, MeshBasicMaterial } from "three";
import { aged, createStage, type Ball, type StageOptions, type Trail } from "@/components/landscape/stage";
import { BAND_HIGH, INK } from "@/lib/landscape-palette";
import type { Surface } from "@/lib/terrain";
import type { Vector } from "./model";

/*
 * The three approaches on the home page's stage: one surface, one start, and
 * a run for each approach, drawn as far as the reader has taken it. The
 * figure (approaches.tsx) decides how far that is.
 */

/** A dot where each step was taken from, in the surface's units. */
const DOT = 0.019;
/** The paths are a little finer than the home page's, as they double back. */
const WEIGHT = 0.8;

/** How much of a run to show. */
export type Progress<Key extends string> = {
  run: Key;
  steps: number;
  /** The epoch under way, or just finished, counted from 0. */
  epoch: number;
};

export type RunPath = {
  points: readonly Vector[];
  stepsPerEpoch: number;
  /** How long a step takes to draw, in seconds. */
  glide: number;
};

type Epoch = { group: Group; trail: Trail; dots: Mesh<CircleGeometry, MeshBasicMaterial>[]; from: number };

export type ApproachesScene<Key extends string> = {
  show: (progress: Progress<Key>) => void;
  rotate: (azimuth: number, elevation: number) => void;
  dispose: () => void;
};

export function createApproachesScene<Key extends string>(
  host: HTMLElement,
  surface: Surface,
  paths: Record<Key, RunPath>,
  first: Progress<Key>,
  options: StageOptions,
): ApproachesScene<Key> {
  const stage = createStage(host, surface, options, { onFrame, onResize: restyle });

  const dotGeometry = new CircleGeometry(DOT, 24);
  dotGeometry.rotateX(-Math.PI / 2);
  const start = stage.createRing(INK);
  const ball: Ball = stage.createBall(BAND_HIGH);

  // Each run is laid out, epoch by epoch, the first time it is shown.
  const runs = new Map<Key, Epoch[]>();
  function epochsOf(key: Key) {
    let epochs = runs.get(key);
    if (epochs) return epochs;
    const { points, stepsPerEpoch } = paths[key];
    epochs = [];
    for (let from = 0; from < points.length - 1; from += stepsPerEpoch) {
      const visited = points.slice(from, from + stepsPerEpoch + 1);
      const trail = stage.createTrail(stage.groundPath(visited.flat(), 2, from), BAND_HIGH, WEIGHT);
      const dots = visited.slice(0, -1).map(([x, y]) => {
        const dot = new Mesh(
          dotGeometry,
          new MeshBasicMaterial({
            depthWrite: false,
            polygonOffset: true,
            polygonOffsetFactor: -2,
            polygonOffsetUnits: -4,
          }),
        );
        stage.placeOnSurface(dot, x, y);
        return dot;
      });
      const group = new Group();
      group.add(...trail.objects, ...dots);
      stage.scene.add(group);
      epochs.push({ group, trail, dots, from });
    }
    runs.set(key, epochs);
    return epochs;
  }

  let shown = first;
  // Where the ball is, in steps, and the glide that is taking it further.
  let position = first.steps;
  let glide: { from: number; elapsed: number } | null = null;

  function restyle() {
    for (const [key, epochs] of runs) {
      epochs.forEach(({ group, trail, dots }, i) => {
        group.visible = key === shown.run && i <= shown.epoch;
        const age = Math.max(0, shown.epoch - i);
        const layer = 10 * (epochs.length - age);
        trail.style({ age, layer });
        for (const dot of dots) {
          dot.material.color.set(aged(INK, age));
          dot.renderOrder = layer + 3;
          dot.scale.setScalar(age === 0 ? 1 : 0.8);
        }
      });
    }
    const top = 10 * epochsOf(shown.run).length;
    start.material.color.set(aged(INK, Math.min(1, shown.epoch)));
    start.renderOrder = top + 5;
    start.scale.setScalar(stage.markerScale);
    ball.style({ age: 0, layer: top });
  }

  // Draws the run up to `position`, with the ball at the head of it.
  function draw() {
    for (const { trail, dots, from } of epochsOf(shown.run)) {
      const ground = trail.reach(position);
      if (from === 0 || position > from) ball.moveTo(ground);
      dots.forEach((dot, i) => (dot.visible = from + i < position));
    }
  }

  function onFrame(dt: number) {
    if (!glide) return false;
    glide.elapsed += dt;
    const t = Math.min(1, glide.elapsed / paths[shown.run].glide);
    position = glide.from + (shown.steps - glide.from) * (1 - (1 - t) ** 2);
    if (t === 1) glide = null;
    draw();
    return glide !== null;
  }

  function show(next: Progress<Key>) {
    const onward = next.run === shown.run && next.steps >= position;
    shown = next;
    epochsOf(next.run);
    restyle();
    if (onward && !options.reducedMotion) {
      if (next.steps > position) glide = { from: position, elapsed: 0 };
    } else {
      position = next.steps;
      glide = null;
    }
    draw();
    stage.invalidate();
  }

  epochsOf(first.run);
  stage.placeOnSurface(start, ...paths[first.run].points[0]);
  stage.scene.add(start, ball.object);
  stage.open();
  show(first);

  return {
    show,
    rotate: stage.rotate,
    dispose() {
      for (const { trail, dots } of [...runs.values()].flat()) {
        trail.dispose();
        dots.forEach((dot) => dot.material.dispose());
      }
      dotGeometry.dispose();
      start.material.dispose();
      ball.dispose();
      stage.dispose();
    },
  };
}
