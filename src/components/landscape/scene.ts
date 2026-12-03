import {
  BackSide,
  BufferAttribute,
  BufferGeometry,
  Color,
  ColorManagement,
  DoubleSide,
  Group,
  LinearSRGBColorSpace,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  Quaternion,
  RingGeometry,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  Vector2,
  Vector3,
  WebGLRenderer,
} from "three";
import { Line2 } from "three/examples/jsm/lines/Line2.js";
import { LineGeometry } from "three/examples/jsm/lines/LineGeometry.js";
import { LineMaterial } from "three/examples/jsm/lines/LineMaterial.js";
import { EXTENT, descend, randomStart, showcaseStart, type Optimizer, type Run, type Terrain } from "@/lib/terrain";

/*
 * The home page figure: a loss surface drawn as a block diagram (a slab of
 * terrain with its sides cut away, as in a geology textbook), shaded with an
 * ordered dither and banded by contour lines, with Adam and SGD descending
 * it side by side.
 *
 * World axes: θ₁ runs along x, θ₂ along -z, loss is up (y). The surface spans
 * [-1, 1] in both parameters.
 */

// Colours are written straight to the framebuffer as sRGB, so a hex here is
// exactly the hex on screen and the slab's paper matches the page's.
ColorManagement.enabled = false;

const PAPER = "#fdfdfb";
const INK = "#1c1c1a";
export const OPTIMIZER_COLORS: Record<Optimizer, string> = {
  adam: "#1f77b4", // matplotlib's C0
  sgd: "#d9650f", // matplotlib's C1, deepened to hold up on paper
};

/** Height of loss 1 in world units, and depth of the slab below loss 0. */
const HEIGHT = 0.72;
const BASE = 0.2;
/** How many contour bands span loss 0 → 1. Every fifth is drawn heavier. */
const LEVELS = 20;
const SEGMENTS = 160;
/** Paths float this far above the surface so they never sink into it. */
const LIFT = 0.012;
/** Optimiser steps animated per second. */
const STEPS_PER_SECOND = 70;
/** Runs kept on the surface; older ones fade, then go. */
const KEEP = 3;

const ELEVATION = { initial: 0.56, min: 0.3, max: 1.05 };
const AZIMUTH = { initial: -0.62, intro: -1.1, range: 0.75 };

const surfaceVertex = /* glsl */ `
  varying vec3 vWorld;
  varying vec3 vNormal;
  void main() {
    vec4 world = modelMatrix * vec4(position, 1.0);
    vWorld = world.xyz;
    vNormal = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

const surfaceFragment = /* glsl */ `
  uniform vec3 uPaper;
  uniform vec3 uInk;
  uniform vec3 uLight;
  uniform float uHeight;
  uniform float uLevels;
  uniform float uPixel;
  uniform float uLineWidth;
  varying vec3 vWorld;
  varying vec3 vNormal;

  // 4×4 Bayer matrix, as a threshold in (0, 1).
  float bayer(vec2 p) {
    vec2 a = mod(p, 2.0);
    vec2 b = mod(floor(p / 2.0), 2.0);
    float m = 4.0 * (2.0 * a.x * (1.0 - a.y) + 3.0 * a.x * a.y + 3.0 * (1.0 - a.x) * a.y);
    m += 2.0 * b.x * (1.0 - b.y) + 3.0 * b.x * b.y + 3.0 * (1.0 - b.x) * b.y;
    return (m + 0.5) / 16.0;
  }

  void main() {
    vec3 n = normalize(vNormal);
    float lambert = clamp(dot(n, uLight), 0.0, 1.0);
    // Shadow, gently curved so flat ground stays almost clean paper.
    float shade = pow(1.0 - lambert, 1.1);

    vec2 cell = floor(gl_FragCoord.xy / uPixel);
    float dots = step(bayer(cell), shade * 0.92);
    vec3 color = mix(uPaper, uInk, dots * 0.34);

    // Contours: lines of equal loss, which on the cut sides of the slab
    // become horizontal strata.
    float level = vWorld.y / uHeight * uLevels;
    float width = fwidth(level);
    float distance = abs(fract(level - 0.5) - 0.5) / max(width, 1e-4);
    bool index = mod(floor(level + 0.5), 5.0) == 0.0;
    float line = 1.0 - smoothstep(0.0, uLineWidth * (index ? 1.6 : 1.0), distance);
    color = mix(color, uInk, line * (index ? 0.62 : 0.34));

    gl_FragColor = vec4(color, 1.0);
  }
`;

function hexToVec3(hex: string) {
  const c = new Color(hex);
  return new Vector3(c.r, c.g, c.b);
}

export type RunProgress = Record<Optimizer, { step: number; loss: number; done: boolean }>;

export type LandscapeCallbacks = {
  /** Called as a run animates (at most once a frame). */
  onProgress: (progress: RunProgress, runs: Record<Optimizer, Run>) => void;
  /** Called once both optimisers in a run have settled. */
  onFinish: (runs: Record<Optimizer, Run>) => void;
  /** Screen positions (in CSS px, relative to the canvas) for axis labels. */
  onLabels: (labels: Record<"theta1" | "theta2" | "loss", { x: number; y: number } | null>) => void;
};

type Trace = {
  group: Group;
  runs: Record<Optimizer, Run>;
  lines: Record<Optimizer, { line: Line2; ghost: Line2 }>;
  balls: Record<Optimizer, Group>;
  marker: Mesh;
  elapsed: number;
  done: boolean;
};

export type Landscape = {
  /** Drops both optimisers at (θ₁, θ₂). */
  start: (x: number, y: number) => void;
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
  callbacks: LandscapeCallbacks,
  { reducedMotion }: { reducedMotion: boolean },
): Landscape {
  let terrain = initialTerrain;
  const heightAt = (x: number, y: number) => terrain.loss(x, y) * HEIGHT;

  const renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" });
  renderer.outputColorSpace = LinearSRGBColorSpace;
  renderer.setClearColor(0x000000, 0);
  const canvas = renderer.domElement;
  canvas.style.display = "block";
  canvas.style.width = "100%";
  canvas.style.height = "100%";
  host.appendChild(canvas);

  const scene = new Scene();
  const camera = new PerspectiveCamera(17, 1, 0.1, 100);
  const target = new Vector3(0, HEIGHT * 0.32, 0);

  // ── The slab ────────────────────────────────────────────────────────────

  const surfaceMaterial = new ShaderMaterial({
    vertexShader: surfaceVertex,
    fragmentShader: surfaceFragment,
    uniforms: {
      uPaper: { value: hexToVec3(PAPER) },
      uInk: { value: hexToVec3(INK) },
      uLight: { value: new Vector3(-0.55, 0.75, 0.38).normalize() },
      uHeight: { value: HEIGHT },
      uLevels: { value: LEVELS },
      uPixel: { value: 2 },
      uLineWidth: { value: 1 },
    },
    side: DoubleSide,
    // Push the slab back a touch so lines along its surface win the depth test.
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 1,
  });

  const top = new PlaneGeometry(2 * EXTENT, 2 * EXTENT, SEGMENTS, SEGMENTS);
  top.rotateX(-Math.PI / 2);
  const topMesh = new Mesh(top, surfaceMaterial);
  scene.add(topMesh);

  // Four walls, each a strip from the surface's edge down to the base.
  const walls = [0, 1, 2, 3].map(() => {
    const geometry = new BufferGeometry();
    const count = (SEGMENTS + 1) * 2;
    geometry.setAttribute("position", new BufferAttribute(new Float32Array(count * 3), 3));
    geometry.setAttribute("normal", new BufferAttribute(new Float32Array(count * 3), 3));
    const index: number[] = [];
    for (let i = 0; i < SEGMENTS; i++) {
      const a = i * 2;
      index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
    geometry.setIndex(index);
    const mesh = new Mesh(geometry, surfaceMaterial);
    scene.add(mesh);
    return geometry;
  });

  // The slab's outline: top edges, corners and base, in ink.
  const outlineMaterial = new LineMaterial({
    color: INK,
    linewidth: 1.15,
    transparent: true,
    opacity: 0.8,
  });
  const outline = new Line2(new LineGeometry(), outlineMaterial);
  scene.add(outline);
  const baseOutline = new Line2(new LineGeometry(), outlineMaterial);
  scene.add(baseOutline);
  const corners = new Group();
  scene.add(corners);

  // Edge k runs along one side of the square, from corner k to corner k+1.
  const edgePoint = (side: number, t: number): [number, number] => {
    const s = -EXTENT + 2 * EXTENT * t;
    switch (side) {
      case 0:
        return [s, -EXTENT];
      case 1:
        return [EXTENT, s];
      case 2:
        return [-s, EXTENT];
      default:
        return [-EXTENT, -s];
    }
  };
  // Outward normal of each wall, in world space (θ₂ runs along -z).
  const wallNormals = [
    [0, 0, 1],
    [1, 0, 0],
    [0, 0, -1],
    [-1, 0, 0],
  ];

  function buildSlab() {
    const positions = top.attributes.position as BufferAttribute;
    const normals = top.attributes.normal as BufferAttribute;
    for (let i = 0; i < positions.count; i++) {
      const x = positions.getX(i);
      const y = -positions.getZ(i);
      positions.setY(i, heightAt(x, y));
      const [gx, gy] = terrain.gradient(x, y);
      // Normal of y = h(x, -z): (-∂h/∂x, 1, ∂h/∂θ₂) normalised.
      const n = new Vector3(-gx * HEIGHT, 1, gy * HEIGHT).normalize();
      normals.setXYZ(i, n.x, n.y, n.z);
    }
    positions.needsUpdate = true;
    normals.needsUpdate = true;
    top.computeBoundingSphere();

    const rim: number[] = [];
    walls.forEach((geometry, side) => {
      const p = geometry.attributes.position as BufferAttribute;
      const n = geometry.attributes.normal as BufferAttribute;
      const [nx, ny, nz] = wallNormals[side];
      for (let i = 0; i <= SEGMENTS; i++) {
        const [x, y] = edgePoint(side, i / SEGMENTS);
        const h = heightAt(x, y);
        p.setXYZ(i * 2, x, h, -y);
        p.setXYZ(i * 2 + 1, x, -BASE, -y);
        n.setXYZ(i * 2, nx, ny, nz);
        n.setXYZ(i * 2 + 1, nx, ny, nz);
        if (i < SEGMENTS || side === 3) rim.push(x, h, -y);
      }
      p.needsUpdate = true;
      n.needsUpdate = true;
      geometry.computeBoundingSphere();
    });
    silhouette = [];
    for (let i = 0; i < rim.length; i += 3 * 8) {
      silhouette.push(new Vector3(rim[i], rim[i + 1], rim[i + 2]));
    }
    for (let side = 0; side < 4; side++) {
      const [x, y] = edgePoint(side, 0);
      silhouette.push(new Vector3(x, -BASE, -y), new Vector3(x, heightAt(x, y), -y));
    }

    outline.geometry.dispose();
    outline.geometry = new LineGeometry().setPositions(rim);
    outline.computeLineDistances();

    const base: number[] = [];
    for (let side = 0; side <= 4; side++) {
      const [x, y] = edgePoint(side % 4, 0);
      base.push(x, -BASE, -y);
    }
    baseOutline.geometry.dispose();
    baseOutline.geometry = new LineGeometry().setPositions(base);

    corners.children.forEach((child) => (child as Line2).geometry.dispose());
    corners.clear();
    for (let side = 0; side < 4; side++) {
      const [x, y] = edgePoint(side, 0);
      const corner = new Line2(
        new LineGeometry().setPositions([x, heightAt(x, y), -y, x, -BASE, -y]),
        outlineMaterial,
      );
      corners.add(corner);
    }
  }

  // ── Runs ────────────────────────────────────────────────────────────────

  const traces: Trace[] = [];
  const ballGeometry = new SphereGeometry(0.03, 20, 14);
  const ballOutlineGeometry = new SphereGeometry(0.03 * 1.32, 20, 14);
  const ballOutlineMaterial = new MeshBasicMaterial({ color: INK, side: BackSide });
  const ringGeometry = new RingGeometry(0.024, 0.036, 40);
  ringGeometry.rotateX(-Math.PI / 2);

  const surfacePoint = (x: number, y: number, lift = 0) =>
    new Vector3(x, heightAt(x, y) + lift, -y);
  const up = new Vector3(0, 1, 0);

  // Orients a flat marker so it lies on the surface at (x, y).
  function placeOnSurface(object: Mesh, x: number, y: number) {
    const [gx, gy] = terrain.gradient(x, y);
    const n = new Vector3(-gx * HEIGHT, 1, gy * HEIGHT).normalize();
    object.position.copy(surfacePoint(x, y, LIFT * 0.6));
    object.quaternion.copy(new Quaternion().setFromUnitVectors(up, n));
  }

  function makeLine(color: string, ghost: boolean) {
    const material = new LineMaterial({
      color,
      linewidth: ghost ? 1.3 : 2.4,
      transparent: true,
      opacity: ghost ? 0.4 : 1,
      dashed: ghost,
      dashSize: 0.025,
      gapSize: 0.02,
      depthTest: !ghost,
      depthWrite: false,
    });
    material.resolution.set(width, height);
    return material;
  }

  function addTrace(x: number, y: number) {
    const runs = {
      adam: descend(terrain, "adam", x, y),
      sgd: descend(terrain, "sgd", x, y),
    };
    const group = new Group();
    const lines = {} as Trace["lines"];
    const balls = {} as Trace["balls"];
    (["sgd", "adam"] as Optimizer[]).forEach((optimizer, order) => {
      const run = runs[optimizer];
      const positions: number[] = [];
      for (let i = 0; i <= run.steps; i++) {
        const px = run.points[i * 3];
        const py = run.points[i * 3 + 1];
        positions.push(px, run.points[i * 3 + 2] * HEIGHT + LIFT, -py);
      }
      // A single-step run still needs a segment to draw.
      if (run.steps === 0) positions.push(...positions);
      const geometry = new LineGeometry().setPositions(positions);
      const line = new Line2(geometry, makeLine(OPTIMIZER_COLORS[optimizer], false));
      const ghost = new Line2(geometry, makeLine(OPTIMIZER_COLORS[optimizer], true));
      ghost.computeLineDistances();
      // Hidden stretches show through as a faint dashed line, drawn first.
      ghost.renderOrder = 1;
      line.renderOrder = 2 + order;
      geometry.instanceCount = 0;
      group.add(ghost, line);
      lines[optimizer] = { line, ghost };

      const ball = new Group();
      const fill = new Mesh(
        ballGeometry,
        new MeshBasicMaterial({ color: OPTIMIZER_COLORS[optimizer], transparent: true }),
      );
      fill.renderOrder = 4;
      // Seen faintly through any ridge in front of it, like the dashed paths.
      const ghostBall = new Mesh(
        ballGeometry,
        new MeshBasicMaterial({
          color: OPTIMIZER_COLORS[optimizer],
          transparent: true,
          opacity: 0.35,
          depthTest: false,
          depthWrite: false,
        }),
      );
      ghostBall.renderOrder = 1;
      ball.add(new Mesh(ballOutlineGeometry, ballOutlineMaterial), fill, ghostBall);
      ball.position.set(positions[0], positions[1], positions[2]);
      group.add(ball);
      balls[optimizer] = ball;
    });

    const marker = new Mesh(
      ringGeometry,
      new MeshBasicMaterial({ color: INK, transparent: true, opacity: 0.85, depthWrite: false }),
    );
    placeOnSurface(marker, x, y);
    group.add(marker);
    scene.add(group);

    const trace: Trace = { group, runs, lines, balls, marker, elapsed: 0, done: false };
    traces.push(trace);

    // Fade the older runs; drop the oldest.
    while (traces.length > KEEP) disposeTrace(traces.shift()!);
    traces.forEach((t, i) => {
      const age = traces.length - 1 - i;
      const opacity = age === 0 ? 1 : age === 1 ? 0.38 : 0.18;
      setTraceOpacity(t, opacity);
    });

    if (reducedMotion) advance(trace, Infinity);
    invalidate();
  }

  function setTraceOpacity(trace: Trace, opacity: number) {
    (Object.keys(trace.lines) as Optimizer[]).forEach((optimizer) => {
      const { line, ghost } = trace.lines[optimizer];
      line.material.opacity = opacity;
      ghost.material.opacity = 0.4 * opacity;
      const [outlineMesh, fill, ghostBall] = trace.balls[optimizer].children as Mesh[];
      (fill.material as MeshBasicMaterial).opacity = opacity;
      (ghostBall.material as MeshBasicMaterial).opacity = 0.35 * opacity;
      // Faded balls lose their ink outline, so they read as traces, not as the
      // current run.
      outlineMesh.visible = opacity === 1;
      trace.balls[optimizer].scale.setScalar(opacity === 1 ? 1 : 0.7);
    });
    (trace.marker.material as MeshBasicMaterial).opacity = 0.85 * opacity;
  }

  function disposeTrace(trace: Trace) {
    scene.remove(trace.group);
    (Object.keys(trace.lines) as Optimizer[]).forEach((optimizer) => {
      const { line, ghost } = trace.lines[optimizer];
      line.geometry.dispose();
      line.material.dispose();
      ghost.material.dispose();
      trace.balls[optimizer].children
        .slice(1)
        .forEach((child) => ((child as Mesh).material as MeshBasicMaterial).dispose());
    });
    (trace.marker.material as MeshBasicMaterial).dispose();
  }

  // Moves a run on by `seconds`, drawing each optimiser's path up to the step
  // it has reached and rolling its ball there.
  function advance(trace: Trace, seconds: number) {
    trace.elapsed += seconds;
    const reached = Math.floor(trace.elapsed * STEPS_PER_SECOND);
    const progress = {} as RunProgress;
    let allDone = true;
    (["adam", "sgd"] as Optimizer[]).forEach((optimizer) => {
      const run = trace.runs[optimizer];
      const step = Math.min(reached, run.steps);
      const { line } = trace.lines[optimizer];
      line.geometry.instanceCount = Math.max(step, run.steps === 0 ? 1 : 0);
      const i = step * 3;
      trace.balls[optimizer].position.set(
        run.points[i],
        run.points[i + 2] * HEIGHT + LIFT,
        -run.points[i + 1],
      );
      const done = step >= run.steps;
      progress[optimizer] = { step, loss: run.points[i + 2], done };
      if (!done) allDone = false;
    });
    callbacks.onProgress(progress, trace.runs);
    if (allDone && !trace.done) {
      trace.done = true;
      callbacks.onFinish(trace.runs);
    }
  }

  // ── Hover marker ────────────────────────────────────────────────────────

  const hover = new Mesh(
    ringGeometry,
    new MeshBasicMaterial({ color: INK, transparent: true, opacity: 0.45, depthWrite: false }),
  );
  hover.visible = false;
  hover.renderOrder = 5;
  scene.add(hover);

  // ── Camera ──────────────────────────────────────────────────────────────

  let azimuth = reducedMotion ? AZIMUTH.initial : AZIMUTH.intro;
  let elevation = ELEVATION.initial;
  let width = 1;
  let height = 1;
  let introElapsed = reducedMotion ? Infinity : 0;
  const INTRO_SECONDS = 2.4;

  // Points on the slab's outline, for framing it: the rim every few
  // segments and the base's corners. Refreshed with the surface.
  let silhouette: Vector3[] = [];
  const projected = new Vector3();

  // Puts the camera at the current angles, then frames the slab: the
  // distance is searched so its outline just fits the margins, and the view
  // is shifted so it sits centred. Turning the slab reframes it as it goes.
  function placeCamera() {
    const aim = (d: number) => {
      camera.position.set(
        target.x + d * Math.cos(elevation) * Math.sin(azimuth),
        target.y + d * Math.sin(elevation),
        target.z + d * Math.cos(elevation) * Math.cos(azimuth),
      );
      camera.lookAt(target);
      camera.updateMatrixWorld();
    };
    const bounds = () => {
      let minX = Infinity;
      let maxX = -Infinity;
      let minY = Infinity;
      let maxY = -Infinity;
      for (const point of silhouette) {
        projected.copy(point).project(camera);
        minX = Math.min(minX, projected.x);
        maxX = Math.max(maxX, projected.x);
        minY = Math.min(minY, projected.y);
        maxY = Math.max(maxY, projected.y);
      }
      return { minX, maxX, minY, maxY };
    };

    camera.clearViewOffset();
    // Room for the axis labels around the slab, in NDC.
    const marginX = 0.84;
    const marginY = 0.8;
    let lo = 1;
    let hi = 60;
    for (let k = 0; k < 22; k++) {
      const d = (lo + hi) / 2;
      aim(d);
      const b = bounds();
      if (b.maxX - b.minX <= 2 * marginX && b.maxY - b.minY <= 2 * marginY) hi = d;
      else lo = d;
    }
    aim(hi);
    const b = bounds();
    const cx = (b.minX + b.maxX) / 2;
    const cy = (b.minY + b.maxY) / 2;
    camera.setViewOffset(width, height, (cx * width) / 2, (-cy * height) / 2, width, height);
    camera.updateMatrixWorld();
  }

  function resize() {
    const rect = host.getBoundingClientRect();
    width = Math.max(1, Math.round(rect.width));
    height = Math.max(1, Math.round(rect.height));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    renderer.setPixelRatio(dpr);
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    // Dither cells are 2 CSS px, so they stay the same size on any screen.
    surfaceMaterial.uniforms.uPixel.value = 2 * dpr;
    surfaceMaterial.uniforms.uLineWidth.value = 0.75 * dpr;
    const resolution = new Vector2(width, height);
    outlineMaterial.resolution.copy(resolution);
    traces.forEach((trace) =>
      Object.values(trace.lines).forEach(({ line, ghost }) => {
        line.material.resolution.copy(resolution);
        ghost.material.resolution.copy(resolution);
      }),
    );
    placeCamera();
    invalidate();
  }

  // ── Labels ──────────────────────────────────────────────────────────────

  function updateLabels() {
    const toScreen = (point: Vector3) => {
      const p = projected.copy(point).project(camera);
      if (p.z > 1) return null;
      return { x: ((p.x + 1) / 2) * width, y: ((1 - p.y) / 2) * height };
    };
    // θ₁ and θ₂ sit just beyond the base edges nearest the viewer.
    const front = Math.cos(azimuth) >= 0 ? EXTENT : -EXTENT; // z of the near θ₁ edge
    const side = Math.sin(azimuth) >= 0 ? EXTENT : -EXTENT; // x of the near θ₂ edge
    const pad = 0.16;
    // "loss" goes beside the vertical edge furthest to the left on screen.
    let loss: { x: number; y: number } | null = null;
    for (const x of [-EXTENT, EXTENT]) {
      for (const z of [-EXTENT, EXTENT]) {
        const mid = toScreen(new Vector3(x, (heightAt(x, -z) - BASE) / 2, z));
        if (mid && (!loss || mid.x < loss.x)) loss = mid;
      }
    }
    callbacks.onLabels({
      theta1: toScreen(new Vector3(0, -BASE, front + Math.sign(front) * pad)),
      theta2: toScreen(new Vector3(side + Math.sign(side) * pad, -BASE, 0)),
      loss: loss && { x: loss.x - 24, y: loss.y },
    });
  }

  // ── Picking ─────────────────────────────────────────────────────────────

  // Where a ray through the canvas point (in CSS px) meets the slab, as
  // (θ₁, θ₂), by marching along the ray against the height field.
  function pick(clientX: number, clientY: number): [number, number] | null {
    const rect = canvas.getBoundingClientRect();
    const ndc = new Vector3(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1,
      0.5,
    );
    const origin = camera.position.clone();
    const direction = ndc.unproject(camera).sub(origin).normalize();

    // Clip the ray to the slab's bounding box.
    let tMin = 0;
    let tMax = 100;
    const bounds: [number, number][] = [
      [-EXTENT, EXTENT],
      [-BASE, HEIGHT + 0.01],
      [-EXTENT, EXTENT],
    ];
    for (let axis = 0; axis < 3; axis++) {
      const o = origin.getComponent(axis);
      const d = direction.getComponent(axis);
      const [lo, hi] = bounds[axis];
      if (Math.abs(d) < 1e-9) {
        if (o < lo || o > hi) return null;
        continue;
      }
      let t0 = (lo - o) / d;
      let t1 = (hi - o) / d;
      if (t0 > t1) [t0, t1] = [t1, t0];
      tMin = Math.max(tMin, t0);
      tMax = Math.min(tMax, t1);
      if (tMin > tMax) return null;
    }

    const at = (t: number) => origin.clone().addScaledVector(direction, t);
    const below = (p: Vector3) => p.y <= heightAt(p.x, -p.z);
    const clampXY = (p: Vector3): [number, number] => [
      Math.min(EXTENT, Math.max(-EXTENT, p.x)),
      Math.min(EXTENT, Math.max(-EXTENT, -p.z)),
    ];

    // Entering through a side wall: start on the rim directly above.
    if (below(at(tMin))) return clampXY(at(tMin));

    const samples = 240;
    let previous = tMin;
    for (let i = 1; i <= samples; i++) {
      const t = tMin + ((tMax - tMin) * i) / samples;
      if (below(at(t))) {
        let lo = previous;
        let hi = t;
        for (let k = 0; k < 16; k++) {
          const mid = (lo + hi) / 2;
          if (below(at(mid))) hi = mid;
          else lo = mid;
        }
        return clampXY(at(hi));
      }
      previous = t;
    }
    return null;
  }

  // ── Interaction ─────────────────────────────────────────────────────────

  let pointer: { id: number; x: number; y: number; moved: boolean } | null = null;

  function onPointerDown(event: PointerEvent) {
    if (event.button !== 0) return;
    pointer = { id: event.pointerId, x: event.clientX, y: event.clientY, moved: false };
    // Keep receiving moves if a drag leaves the canvas. (Throws only for a
    // pointer the browser no longer considers active, which is harmless.)
    try {
      canvas.setPointerCapture(event.pointerId);
    } catch {}
  }

  function onPointerMove(event: PointerEvent) {
    if (pointer && pointer.id === event.pointerId) {
      const dx = event.clientX - pointer.x;
      const dy = event.clientY - pointer.y;
      if (!pointer.moved && Math.hypot(dx, dy) > 5) {
        pointer.moved = true;
        canvas.style.cursor = "grabbing";
        hover.visible = false;
      }
      if (pointer.moved) {
        rotate(-dx * 0.007, event.pointerType === "mouse" ? dy * 0.005 : 0);
        pointer.x = event.clientX;
        pointer.y = event.clientY;
      }
      return;
    }
    if (event.pointerType !== "mouse") return;
    const hit = pick(event.clientX, event.clientY);
    canvas.style.cursor = hit ? "crosshair" : "grab";
    hover.visible = hit !== null;
    if (hit) placeOnSurface(hover, hit[0], hit[1]);
    invalidate();
  }

  function onPointerUp(event: PointerEvent) {
    if (!pointer || pointer.id !== event.pointerId) return;
    const wasDrag = pointer.moved;
    pointer = null;
    if (canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId);
    canvas.style.cursor = "";
    if (wasDrag) return;
    const hit = pick(event.clientX, event.clientY);
    if (hit) addTrace(hit[0], hit[1]);
  }

  function onPointerLeave() {
    if (hover.visible) {
      hover.visible = false;
      invalidate();
    }
  }

  function onPointerCancel() {
    pointer = null;
    canvas.style.cursor = "";
  }

  canvas.addEventListener("pointerdown", onPointerDown);
  canvas.addEventListener("pointermove", onPointerMove);
  canvas.addEventListener("pointerup", onPointerUp);
  canvas.addEventListener("pointercancel", onPointerCancel);
  canvas.addEventListener("pointerleave", onPointerLeave);

  function rotate(dAzimuth: number, dElevation: number) {
    introElapsed = Infinity;
    azimuth = Math.min(
      AZIMUTH.initial + AZIMUTH.range,
      Math.max(AZIMUTH.initial - AZIMUTH.range, azimuth + dAzimuth),
    );
    elevation = Math.min(ELEVATION.max, Math.max(ELEVATION.min, elevation + dElevation));
    placeCamera();
    invalidate();
  }

  // ── Frame loop ──────────────────────────────────────────────────────────

  let frame = 0;
  let last = 0;
  let visible = true;

  function invalidate() {
    if (!frame && visible) {
      last = performance.now();
      frame = requestAnimationFrame(tick);
    }
  }

  function tick(now: number) {
    frame = 0;
    // Cap the step so a stalled tab doesn't jump a run to its end.
    const dt = Math.min((now - last) / 1000, 1 / 20);
    last = now;
    let busy = false;

    if (introElapsed < INTRO_SECONDS) {
      introElapsed += dt;
      const t = Math.min(1, introElapsed / INTRO_SECONDS);
      const ease = 1 - Math.pow(1 - t, 3);
      azimuth = AZIMUTH.intro + (AZIMUTH.initial - AZIMUTH.intro) * ease;
      placeCamera();
      busy = t < 1;
    }

    const current = traces[traces.length - 1];
    if (current && !current.done) {
      advance(current, dt);
      busy = busy || !current.done;
    }

    updateLabels();
    renderer.render(scene, camera);
    if (busy) {
      frame = requestAnimationFrame(tick);
    }
  }

  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(host);

  // Nothing animates while the figure is scrolled out of view.
  const intersection = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) invalidate();
    else if (frame) {
      cancelAnimationFrame(frame);
      frame = 0;
    }
  });
  intersection.observe(host);

  function onContextLost(event: Event) {
    event.preventDefault();
  }
  function onContextRestored() {
    invalidate();
  }
  canvas.addEventListener("webglcontextlost", onContextLost);
  canvas.addEventListener("webglcontextrestored", onContextRestored);

  buildSlab();
  resize();
  addTrace(...showcaseStart(terrain));

  return {
    start: (x, y) => addTrace(x, y),
    startRandom: () => addTrace(...randomStart(terrain)),
    setTerrain(next) {
      terrain = next;
      while (traces.length) disposeTrace(traces.pop()!);
      buildSlab();
      placeCamera();
      hover.visible = false;
      addTrace(...showcaseStart(terrain));
    },
    rotate,
    dispose() {
      cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      intersection.disconnect();
      canvas.removeEventListener("pointerdown", onPointerDown);
      canvas.removeEventListener("pointermove", onPointerMove);
      canvas.removeEventListener("pointerup", onPointerUp);
      canvas.removeEventListener("pointercancel", onPointerCancel);
      canvas.removeEventListener("pointerleave", onPointerLeave);
      canvas.removeEventListener("webglcontextlost", onContextLost);
      canvas.removeEventListener("webglcontextrestored", onContextRestored);
      while (traces.length) disposeTrace(traces.pop()!);
      top.dispose();
      walls.forEach((geometry) => geometry.dispose());
      outline.geometry.dispose();
      baseOutline.geometry.dispose();
      corners.children.forEach((child) => (child as Line2).geometry.dispose());
      outlineMaterial.dispose();
      surfaceMaterial.dispose();
      ballGeometry.dispose();
      ballOutlineGeometry.dispose();
      ballOutlineMaterial.dispose();
      ringGeometry.dispose();
      (hover.material as MeshBasicMaterial).dispose();
      renderer.dispose();
      canvas.remove();
    },
  };
}
