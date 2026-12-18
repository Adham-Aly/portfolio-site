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
  Vector3,
  WebGLRenderer,
} from "three";
import { Line2 } from "three/examples/jsm/lines/Line2.js";
import { LineGeometry } from "three/examples/jsm/lines/LineGeometry.js";
import { LineMaterial } from "three/examples/jsm/lines/LineMaterial.js";
import { BEDROCK, INK, OPTIMIZER_COLORS, PAPER, depthRampGlsl } from "@/lib/landscape-palette";
import { EXTENT, descend, randomStart, showcaseStart, type Optimizer, type Run, type Terrain } from "@/lib/terrain";

/*
 * The home page figure: a loss surface drawn as a block diagram (a slab of
 * terrain with its sides cut away, as in a geology textbook). The ground is
 * tinted by depth in flat bands between contour lines, hill-shaded with an
 * ordered dither on a coarse pixel grid, and Adam and SGD descend it side by
 * side.
 *
 * World axes: θ₁ runs along x, θ₂ along -z, loss is up (y). The surface spans
 * [-1, 1] in both parameters.
 */

// Colours are written straight to the framebuffer as sRGB, so a hex here is
// exactly the hex on screen and the slab's paper matches the page's.
ColorManagement.enabled = false;

/** Height of loss 1 in world units, and depth of the slab below loss 0. */
const HEIGHT = 0.72;
const BASE = 0.2;
/** How many contour bands span loss 0 → 1. Every fifth is drawn heavier. */
const LEVELS = 20;
const SEGMENTS = 160;
/** Paths are resampled at most this far apart (in θ) so they hug the ground. */
const SAMPLE = 0.006;
/** Paths sit this far above the ground; a depth bias does the rest. */
const LIFT = 0.003;
const BALL = 0.028;
/** Optimiser steps animated per second. */
const STEPS_PER_SECOND = 70;
/** Runs kept on the surface; older ones fade, then go. */
const KEEP = 3;
/** A new surface rises out of the old one over this long. */
const MORPH_SECONDS = 0.7;
/** Space kept either side of the slab for the axis labels, in CSS px. */
const LOSS_ROOM = 32;
const THETA_ROOM = 22;
/** Size of one dither cell, in CSS px. */
const CELL = 2;

const ELEVATION = { initial: 0.62, min: 0.42, max: 1.05 };
const AZIMUTH = { initial: -0.62, intro: -1.1, range: 0.75 };
const INTRO_SECONDS = 2.4;

// Lit from the upper left and a little behind, as seen from the opening
// view, so the slopes facing the viewer carry the shading that shows their
// shape (and the two cut faces in view get distinct tones).
const LIGHT = new Vector3(-0.4, 0.85, -0.9).normalize();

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

// Shared by the top and the cut faces (which define WALL).
const surfaceFragment = /* glsl */ `
  uniform vec3 uPaper;
  uniform vec3 uInk;
  uniform vec3 uBedrock;
  uniform vec3 uLight;
  uniform float uHeight;
  uniform float uLevels;
  uniform float uPixel;
  uniform float uDpr;
  varying vec3 vWorld;
  varying vec3 vNormal;

  ${depthRampGlsl()}

  // The 2×2 Bayer matrix [0 2; 3 1] at a cell.
  float bayer2(vec2 a) {
    return 2.0 * a.x * (1.0 - a.y) + 3.0 * (1.0 - a.x) * a.y + a.x * a.y;
  }

  // 4×4 Bayer matrix, as a threshold in (0, 1): every one of the sixteen
  // levels exactly once per tile, so each density is an even pattern.
  float bayer(vec2 p) {
    float m = 4.0 * bayer2(mod(p, 2.0)) + bayer2(mod(floor(p / 2.0), 2.0));
    return (m + 0.5) / 16.0;
  }

  void main() {
    float loss = vWorld.y / uHeight;
    float level = loss * uLevels;

    vec2 cell = floor(gl_FragCoord.xy / uPixel);
    vec2 offset = (cell + 0.5) * uPixel - gl_FragCoord.xy;
    float threshold = bayer(cell);

  #ifdef WALL
    // The cut faces are banded by the heavier contours only, as broad strata.
    vec3 base = depthRamp((floor(level / 5.0) + 0.5) * 5.0 / uLevels);
  #else
    // Depth tint from a palette of one colour per contour band, dithered
    // between neighbouring bands so the ramp is smooth but every cell is a
    // single palette colour. The level is taken at the cell's centre so the
    // cells stay square.
    float cellLevel = level + clamp(dFdx(level) * offset.x + dFdy(level) * offset.y, -0.5, 0.5) - 0.5;
    float lower = floor(cellLevel);
    float pick = lower + step(bayer(cell + vec2(2.0, 1.0)), fract(cellLevel));
    vec3 base = depthRamp((pick + 0.5) / uLevels);
  #endif

    vec3 n = normalize(vNormal);
    float lambert = dot(n, uLight);
  #ifdef WALL
    // The cut faces: the same bands, washed back so the top stays the
    // subject, and plain stone below the lowest point. Each face gets one
    // flat tone from its angle to the light.
    base = loss < 0.0 ? uBedrock : mix(base, uPaper, 0.72);
    // Rounded to an eighth, so each face is one of the dither's regular
    // patterns (a quarter, a half, ...) rather than an irregular weave.
    float shade = floor((0.08 + 0.3 * (1.0 - clamp(lambert, 0.0, 1.0))) * 8.0 + 0.5) / 8.0;
    float light = 0.0;
  #else
    // Hill shading relative to flat ground: slopes facing away from the
    // light darken, slopes facing it lighten.
    float relief = lambert - uLight.y;
    float shade = clamp(-relief * 1.7, 0.0, 1.0);
    float light = clamp(relief * 3.0, 0.0, 1.0);
  #endif

    // Ordered dither on a coarse grid. Both terms are extrapolated to the
    // centre of their cell, so every cell is one solid square rather than
    // being split wherever the shading crosses a threshold inside it.
    shade += clamp(dFdx(shade) * offset.x + dFdy(shade) * offset.y, -0.08, 0.08);
    light += clamp(dFdx(light) * offset.x + dFdy(light) * offset.y, -0.08, 0.08);
    float tiers = shade * 2.0;
    float tier = floor(tiers) + step(threshold, fract(tiers));
    // Shadows go a touch cool, so they read as shade rather than as a
    // dirtier version of the tint.
    vec3 color = base * mix(vec3(1.0), vec3(0.83, 0.84, 0.89), tier * 0.5);
    color = mix(color, uPaper, step(threshold, light) * (1.0 - min(tier, 1.0)) * 0.4);

    // Contours: lines of equal loss, which on the cut faces become strata.
    // Distances are in device pixels; lines thin out where they crowd
    // together (steep ground seen edge-on) instead of clogging into a smear.
    float width = max(fwidth(level), 1e-5);
    float dist = abs(fract(level - 0.5) - 0.5) / width;
    float spacing = 1.0 / width;
    bool index = mod(floor(level + 0.5), 5.0) == 0.0;
    float halfWidth = uDpr * (index ? 0.72 : 0.45);
    float line = clamp(halfWidth + 0.5 - dist, 0.0, 1.0);
    line *= index
      ? smoothstep(2.0 * uDpr, 4.0 * uDpr, spacing)
      : smoothstep(3.0 * uDpr, 6.0 * uDpr, spacing);
  #ifdef WALL
    line *= loss < 0.0 || !index ? 0.0 : 0.8;
  #endif
    vec3 ink = mix(depthRamp(loss) * 0.55, uInk, 0.45);
    color = mix(color, ink, line * (index ? 0.85 : 0.5));

    gl_FragColor = vec4(color, 1.0);
  }
`;

function hexToVec3(hex: string) {
  const c = new Color(hex);
  return new Vector3(c.r, c.g, c.b);
}

/** `color` mixed `amount` of the way to paper, as a hex string. */
function fade(color: string, amount: number) {
  return `#${new Color(color).lerp(new Color(PAPER), amount).getHexString()}`;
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

/** A run's path, resampled densely along the ground. */
type Path = {
  /** x, y, z per sample, flattened. */
  positions: Float32Array;
  /** The (fractional) optimiser step each sample belongs to. */
  steps: Float32Array;
  count: number;
};

type TraceLine = {
  line: Line2;
  casing: Line2;
  ghost: Line2;
  ball: Group;
  path: Path;
  /** Index of the first sample not yet reached. */
  cursor: number;
  /** Where the ball touches the ground. */
  ground: Vector3;
};

type Trace = {
  group: Group;
  runs: Record<Optimizer, Run>;
  lines: Record<Optimizer, TraceLine>;
  marker: Mesh;
  elapsed: number;
  done: boolean;
  /** Waiting for a new surface to finish rising before it starts. */
  held: boolean;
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

  // A software rasteriser (SwiftShader, or a blocklisted GPU) would draw this
  // at a few frames a second and stall the GPU process reading every frame
  // back for compositing, so it is refused like no WebGL at all: the caller
  // falls back to the still drawing. The context is asked for here rather
  // than by three.js, which would log a refusal as an error.
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("webgl2", {
    antialias: true,
    alpha: true,
    depth: true,
    stencil: false,
    powerPreference: "low-power",
    failIfMajorPerformanceCaveat: true,
  });
  if (!context) throw new Error("No hardware-accelerated WebGL 2");
  const renderer = new WebGLRenderer({ canvas, context, antialias: true, alpha: true });
  renderer.outputColorSpace = LinearSRGBColorSpace;
  renderer.setClearColor(0x000000, 0);
  canvas.style.display = "block";
  canvas.style.width = "100%";
  canvas.style.height = "100%";
  host.appendChild(canvas);

  const scene = new Scene();
  const camera = new PerspectiveCamera(17, 1, 0.1, 100);
  const target = new Vector3(0, HEIGHT * 0.32, 0);

  // ── The slab ────────────────────────────────────────────────────────────

  const uniforms = {
    uPaper: { value: hexToVec3(PAPER) },
    uInk: { value: hexToVec3(INK) },
    uBedrock: { value: hexToVec3(BEDROCK) },
    uLight: { value: LIGHT },
    uHeight: { value: HEIGHT },
    uLevels: { value: LEVELS },
    uPixel: { value: CELL },
    uDpr: { value: 1 },
  };
  const surfaceOptions = {
    vertexShader: surfaceVertex,
    fragmentShader: surfaceFragment,
    uniforms,
    side: DoubleSide,
    // Push the slab back a touch so lines along its surface win the depth test.
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 1,
  };
  const topMaterial = new ShaderMaterial(surfaceOptions);
  const wallMaterial = new ShaderMaterial({ ...surfaceOptions, defines: { WALL: "" } });

  const top = new PlaneGeometry(2 * EXTENT, 2 * EXTENT, SEGMENTS, SEGMENTS);
  top.rotateX(-Math.PI / 2);
  scene.add(new Mesh(top, topMaterial));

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

  // Four walls, each a strip from the surface's edge down to the base: even
  // vertices on the rim, odd ones on the base.
  const walls = wallNormals.map(([nx, ny, nz], side) => {
    const geometry = new BufferGeometry();
    const count = (SEGMENTS + 1) * 2;
    const positions = new Float32Array(count * 3);
    const normals = new Float32Array(count * 3);
    for (let i = 0; i <= SEGMENTS; i++) {
      const [x, y] = edgePoint(side, i / SEGMENTS);
      positions.set([x, 0, -y, x, -BASE, -y], i * 6);
      normals.set([nx, ny, nz, nx, ny, nz], i * 6);
    }
    geometry.setAttribute("position", new BufferAttribute(positions, 3));
    geometry.setAttribute("normal", new BufferAttribute(normals, 3));
    const index: number[] = [];
    for (let i = 0; i < SEGMENTS; i++) {
      const a = i * 2;
      index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
    geometry.setIndex(index);
    scene.add(new Mesh(geometry, wallMaterial));
    return geometry;
  });

  // The slab's outline: rim, corners and base, in ink. Opaque, so it never
  // doubles up where segments meet.
  const lineMaterials = new Set<LineMaterial>();
  const lineMaterial = (options: ConstructorParameters<typeof LineMaterial>[0]) => {
    const material = new LineMaterial(options);
    material.resolution.set(width, height);
    lineMaterials.add(material);
    return material;
  };
  let width = 1;
  let height = 1;

  const outlineMaterial = lineMaterial({ color: fade(INK, 0.12), linewidth: 1.15 });
  const rimLine = new Line2(new LineGeometry(), outlineMaterial);
  const baseLine = new Line2(new LineGeometry(), outlineMaterial);
  const cornerLines = [0, 1, 2, 3].map(() => new Line2(new LineGeometry(), outlineMaterial));
  scene.add(rimLine, baseLine, ...cornerLines);

  // Writes a polyline into a LineGeometry, in place when the number of
  // points is unchanged (so morphing frames don't allocate GPU buffers).
  function writeLine(line: Line2, points: ArrayLike<number>) {
    const segments = points.length / 3 - 1;
    const start = line.geometry.getAttribute("instanceStart") as { data?: { array: Float32Array; needsUpdate: boolean } } | undefined;
    const data = start?.data;
    if (data && data.array.length === segments * 6) {
      for (let i = 0; i < segments; i++) {
        for (let k = 0; k < 3; k++) {
          data.array[i * 6 + k] = points[i * 3 + k];
          data.array[i * 6 + 3 + k] = points[(i + 1) * 3 + k];
        }
      }
      data.needsUpdate = true;
      line.geometry.computeBoundingSphere();
    } else {
      line.geometry.dispose();
      line.geometry = new LineGeometry().setPositions(Array.from(points));
    }
  }

  // Points on the slab's outline, for framing it. Refreshed with the surface.
  const silhouette: Vector3[] = [];
  // Height of the rim at each corner (corner k starts edge k).
  const cornerHeights = [0, 0, 0, 0];

  /** The surface's vertex data for a terrain, ready to copy or blend in. */
  type SlabData = { top: Float32Array; topNormals: Float32Array; walls: Float32Array[] };

  function slabData(of: Terrain): SlabData {
    const positions = (top.attributes.position as BufferAttribute).array as Float32Array;
    const topPositions = new Float32Array(positions);
    const topNormals = new Float32Array(positions.length);
    for (let i = 0; i < topPositions.length; i += 3) {
      const x = topPositions[i];
      const y = -topPositions[i + 2];
      topPositions[i + 1] = of.loss(x, y) * HEIGHT;
      const [gx, gy] = of.gradient(x, y);
      // Normal of y = h(x, -z): (-∂h/∂x, 1, ∂h/∂θ₂) normalised.
      const nx = -gx * HEIGHT;
      const nz = gy * HEIGHT;
      const length = Math.hypot(nx, 1, nz);
      topNormals[i] = nx / length;
      topNormals[i + 1] = 1 / length;
      topNormals[i + 2] = nz / length;
    }
    const wallPositions = walls.map((geometry) => {
      const array = new Float32Array((geometry.attributes.position as BufferAttribute).array);
      for (let i = 0; i <= SEGMENTS; i++) {
        array[i * 6 + 1] = of.loss(array[i * 6], -array[i * 6 + 2]) * HEIGHT;
      }
      return array;
    });
    return { top: topPositions, topNormals, walls: wallPositions };
  }

  function currentSlab(): SlabData {
    return {
      top: new Float32Array((top.attributes.position as BufferAttribute).array),
      topNormals: new Float32Array((top.attributes.normal as BufferAttribute).array),
      walls: walls.map((g) => new Float32Array((g.attributes.position as BufferAttribute).array)),
    };
  }

  // Shows `from` blended `t` of the way to `to` (or just `to`).
  function showSlab(to: SlabData, from?: SlabData, t = 1) {
    const blend = (out: Float32Array, a: Float32Array | undefined, b: Float32Array) => {
      if (!a || t >= 1) out.set(b);
      else for (let i = 0; i < out.length; i++) out[i] = a[i] + (b[i] - a[i]) * t;
    };
    const positions = top.attributes.position as BufferAttribute;
    const normals = top.attributes.normal as BufferAttribute;
    blend(positions.array as Float32Array, from?.top, to.top);
    blend(normals.array as Float32Array, from?.topNormals, to.topNormals);
    if (from && t < 1) {
      const n = normals.array as Float32Array;
      for (let i = 0; i < n.length; i += 3) {
        const length = Math.hypot(n[i], n[i + 1], n[i + 2]) || 1;
        n[i] /= length;
        n[i + 1] /= length;
        n[i + 2] /= length;
      }
    }
    positions.needsUpdate = true;
    normals.needsUpdate = true;
    top.computeBoundingSphere();

    const rim: number[] = [];
    walls.forEach((geometry, side) => {
      const p = geometry.attributes.position as BufferAttribute;
      blend(p.array as Float32Array, from?.walls[side], to.walls[side]);
      p.needsUpdate = true;
      geometry.computeBoundingSphere();
      const array = p.array as Float32Array;
      cornerHeights[side] = array[1];
      for (let i = 0; i < SEGMENTS || (side === 3 && i === SEGMENTS); i++) {
        rim.push(array[i * 6], array[i * 6 + 1], array[i * 6 + 2]);
      }
    });

    writeLine(rimLine, rim);
    const base: number[] = [];
    for (let side = 0; side <= 4; side++) {
      const [x, y] = edgePoint(side % 4, 0);
      base.push(x, -BASE, -y);
    }
    writeLine(baseLine, base);
    cornerLines.forEach((line, side) => {
      const [x, y] = edgePoint(side, 0);
      writeLine(line, [x, cornerHeights[side], -y, x, -BASE, -y]);
    });

    silhouette.length = 0;
    for (let i = 0; i < rim.length; i += 3 * 8) {
      silhouette.push(new Vector3(rim[i], rim[i + 1], rim[i + 2]));
    }
    for (let side = 0; side < 4; side++) {
      const [x, y] = edgePoint(side, 0);
      silhouette.push(new Vector3(x, -BASE, -y));
    }
  }

  // ── Runs ────────────────────────────────────────────────────────────────

  const traces: Trace[] = [];
  // Balls and rings grow a little on small screens, where the slab is small.
  let markerScale = 1;
  const ballGeometry = new SphereGeometry(BALL, 24, 16);
  const ballOutlineGeometry = new SphereGeometry(BALL * 1.3, 24, 16);
  const ballOutlineMaterial = new MeshBasicMaterial({ color: INK, side: BackSide });
  const ringGeometry = new RingGeometry(0.022, 0.034, 48);
  ringGeometry.rotateX(-Math.PI / 2);

  const up = new Vector3(0, 1, 0);
  const normalAt = (x: number, y: number) => {
    const [gx, gy] = terrain.gradient(x, y);
    return new Vector3(-gx * HEIGHT, 1, gy * HEIGHT).normalize();
  };

  // Lays a flat marker on the surface at (x, y).
  function placeOnSurface(object: Mesh, x: number, y: number) {
    object.position.set(x, heightAt(x, y) + LIFT, -y);
    object.quaternion.copy(new Quaternion().setFromUnitVectors(up, normalAt(x, y)));
  }

  // The run's steps, joined by short hops along the ground: a straight line
  // between two of Adam's steps would cut through any hill between them.
  function tracePath(run: Run): Path {
    const positions: number[] = [];
    const steps: number[] = [];
    let lastX = NaN;
    let lastY = NaN;
    const push = (x: number, y: number, step: number, force = false) => {
      if (!force && Math.hypot(x - lastX, y - lastY) < SAMPLE * 0.25) return;
      positions.push(x, heightAt(x, y) + LIFT, -y);
      steps.push(step);
      lastX = x;
      lastY = y;
    };
    const p = run.points;
    push(p[0], p[1], 0, true);
    for (let i = 0; i < run.steps; i++) {
      const [ax, ay, bx, by] = [p[i * 3], p[i * 3 + 1], p[i * 3 + 3], p[i * 3 + 4]];
      const hops = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / SAMPLE));
      for (let j = 1; j <= hops; j++) {
        const t = j / hops;
        push(ax + (bx - ax) * t, ay + (by - ay) * t, i + t, i === run.steps - 1 && j === hops);
      }
    }
    // A line needs two points, even for a run that never moved.
    if (steps.length === 1) {
      positions.push(...positions);
      steps.push(0);
    }
    return { positions: new Float32Array(positions), steps: new Float32Array(steps), count: steps.length };
  }

  function addTrace(x: number, y: number, { held = false } = {}) {
    const runs = {
      adam: descend(terrain, "adam", x, y),
      sgd: descend(terrain, "sgd", x, y),
    };
    const group = new Group();
    const lines = {} as Trace["lines"];
    (["sgd", "adam"] as Optimizer[]).forEach((optimizer) => {
      const color = OPTIMIZER_COLORS[optimizer];
      const path = tracePath(runs[optimizer]);
      const geometry = new LineGeometry().setPositions(path.positions);
      // Paths only test against the ground (no depth writes), so where they
      // cross each other the draw order alone decides, and never flickers.
      const shared = { depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 };
      const line = new Line2(geometry, lineMaterial({ color, linewidth: 2.6, ...shared }));
      // A paper casing keeps each path legible over any tint, and over the
      // other path where they cross.
      const casing = new Line2(geometry, lineMaterial({ color: PAPER, linewidth: 5.6, ...shared }));
      // Stretches hidden behind a ridge show through as a faint dashed line.
      const ghost = new Line2(
        geometry,
        lineMaterial({
          color: fade(color, 0.45),
          linewidth: 1.4,
          dashed: true,
          dashSize: 0.022,
          gapSize: 0.018,
          depthTest: false,
          depthWrite: false,
        }),
      );
      ghost.computeLineDistances();
      geometry.instanceCount = 0;
      group.add(ghost, casing, line);

      const fill = new Mesh(ballGeometry, new MeshBasicMaterial({ color }));
      // Seen faintly through any ridge in front of it, like the dashed paths.
      const ghostBall = new Mesh(
        ballGeometry,
        new MeshBasicMaterial({ color: fade(color, 0.55), depthTest: false, depthWrite: false }),
      );
      const ball = new Group();
      ball.add(new Mesh(ballOutlineGeometry, ballOutlineMaterial), fill, ghostBall);
      group.add(ball);
      lines[optimizer] = { line, casing, ghost, ball, path, cursor: 1, ground: new Vector3() };
    });

    const marker = new Mesh(
      ringGeometry,
      new MeshBasicMaterial({
        color: INK,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -4,
      }),
    );
    placeOnSurface(marker, x, y);
    group.add(marker);
    group.visible = !held;
    scene.add(group);

    const trace: Trace = { group, runs, lines, marker, elapsed: 0, done: false, held };
    traces.push(trace);
    while (traces.length > KEEP) disposeTrace(traces.shift()!);
    traces.forEach((t, i) => styleTrace(t, traces.length - 1 - i));

    if (reducedMotion) advance(trace, Infinity);
    else advance(trace, 0);
    invalidate();
    return trace;
  }

  // Older runs recede: paler, thinner, and drawn under the newest one.
  // Colours are mixed towards paper rather than made transparent, so
  // overlapping segments never double up into beads.
  function styleTrace(trace: Trace, age: number) {
    const amount = [0, 0.55, 0.75][age] ?? 0.75;
    (["sgd", "adam"] as Optimizer[]).forEach((optimizer, order) => {
      const { line, casing, ghost, ball } = trace.lines[optimizer];
      const color = OPTIMIZER_COLORS[optimizer];
      line.material.color.set(fade(color, amount));
      line.material.linewidth = age === 0 ? 2.6 : 1.6;
      casing.material.linewidth = age === 0 ? 5.6 : 3.6;
      casing.visible = age < 2;
      ghost.visible = age === 0;
      const layer = 10 * (KEEP - age);
      casing.renderOrder = layer + 2 * order + 1;
      line.renderOrder = layer + 2 * order + 2;
      ghost.renderOrder = layer;

      const [outline, fill, ghostBall] = ball.children as Mesh[];
      (fill.material as MeshBasicMaterial).color.set(fade(color, amount));
      outline.visible = age === 0;
      ghostBall.visible = age === 0;
      ghostBall.renderOrder = layer;
      fill.renderOrder = layer + 6;
      outline.renderOrder = layer + 6;
      ball.scale.setScalar((age === 0 ? 1 : 0.7) * markerScale);
      placeBall(trace.lines[optimizer]);
    });
    (trace.marker.material as MeshBasicMaterial).color.set(fade(INK, age === 0 ? 0 : amount));
    trace.marker.renderOrder = 10 * (KEEP - age) + 5;
    trace.marker.scale.setScalar(markerScale);
  }

  function disposeTrace(trace: Trace) {
    scene.remove(trace.group);
    (Object.keys(trace.lines) as Optimizer[]).forEach((optimizer) => {
      const { line, casing, ghost, ball } = trace.lines[optimizer];
      line.geometry.dispose();
      for (const material of [line.material, casing.material, ghost.material]) {
        lineMaterials.delete(material);
        material.dispose();
      }
      ball.children
        .slice(1)
        .forEach((child) => ((child as Mesh).material as MeshBasicMaterial).dispose());
    });
    (trace.marker.material as MeshBasicMaterial).dispose();
  }

  // Sits a ball on the ground, whatever its size.
  function placeBall({ ball, ground }: TraceLine) {
    ball.position.copy(ground);
    ball.position.y += BALL * ball.scale.y;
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
      const entry = trace.lines[optimizer];
      const { path } = entry;
      const done = position >= run.steps;
      let ball: [number, number, number];
      if (done) {
        entry.cursor = path.count;
        const i = (path.count - 1) * 3;
        ball = [path.positions[i], path.positions[i + 1], path.positions[i + 2]];
      } else {
        while (entry.cursor < path.count - 1 && path.steps[entry.cursor] <= position) entry.cursor++;
        const b = entry.cursor;
        const a = b - 1;
        const t = Math.min(1, Math.max(0, (position - path.steps[a]) / (path.steps[b] - path.steps[a] || 1)));
        ball = [0, 1, 2].map(
          (k) => path.positions[a * 3 + k] + (path.positions[b * 3 + k] - path.positions[a * 3 + k]) * t,
        ) as [number, number, number];
      }
      // Segments drawn: up to the last sample passed (the ball covers the
      // rest of the way).
      entry.line.geometry.instanceCount = Math.max(0, entry.cursor - 1);
      entry.ground.set(ball[0], ball[1], ball[2]);
      placeBall(entry);
      const step = Math.min(run.steps, Math.floor(position));
      progress[optimizer] = { step, loss: run.points[step * 3 + 2], done };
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
    new MeshBasicMaterial({
      color: fade(INK, 0.25),
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -4,
    }),
  );
  hover.visible = false;
  hover.renderOrder = 100;
  scene.add(hover);

  // ── New surfaces ────────────────────────────────────────────────────────

  let morph: { from: SlabData; to: SlabData; elapsed: number; trace: Trace } | null = null;

  function finishMorph() {
    if (!morph) return;
    const { to, trace } = morph;
    morph = null;
    showSlab(to);
    placeCamera();
    trace.held = false;
    trace.group.visible = true;
  }

  // ── Camera ──────────────────────────────────────────────────────────────

  let azimuth = reducedMotion ? AZIMUTH.initial : AZIMUTH.intro;
  let elevation = ELEVATION.initial;
  let introElapsed = reducedMotion ? Infinity : 0;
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

    camera.aspect = width / height;
    camera.clearViewOffset();
    // Room for the axis labels around the slab, in NDC.
    const marginX = Math.min(0.84, 1 - (LOSS_ROOM + THETA_ROOM) / width);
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
    // A depth range just deep enough for the slab keeps the depth buffer
    // precise, so paths and rings sitting on the ground never flicker.
    camera.near = Math.max(0.05, hi - 1.8);
    camera.far = hi + 1.8;
    const cx = (b.minX + b.maxX) / 2;
    const cy = (b.minY + b.maxY) / 2;
    // "loss" needs more room on its side than θ does on the other.
    const left = (width - ((b.maxX - b.minX) * width) / 2) / 2;
    const nudge = Math.max(0, LOSS_ROOM - left);
    camera.setViewOffset(width, height, (cx * width) / 2 - nudge, (-cy * height) / 2, width, height);
    camera.updateMatrixWorld();
  }

  let dpr = 1;
  function resize() {
    const rect = host.getBoundingClientRect();
    width = Math.max(1, Math.round(rect.width));
    height = Math.max(1, Math.round(rect.height));
    dpr = Math.min(window.devicePixelRatio || 1, 3);
    renderer.setPixelRatio(dpr);
    renderer.setSize(width, height, false);
    // Dither cells are about the same size in CSS px on any screen, rounded
    // to whole device pixels so that at a fractional ratio they stay even.
    uniforms.uPixel.value = Math.max(1, Math.round(CELL * dpr));
    uniforms.uDpr.value = dpr;
    lineMaterials.forEach((material) => material.resolution.set(width, height));
    markerScale = Math.min(1.4, Math.max(1, Math.sqrt(560 / width)));
    hover.scale.setScalar(markerScale);
    traces.forEach((trace, i) => styleTrace(trace, traces.length - 1 - i));
    placeCamera();
    // Resizing the canvas clears it: draw again before the browser paints,
    // or the figure blinks out for a frame.
    render();
  }

  // ── Labels ──────────────────────────────────────────────────────────────

  function updateLabels() {
    const toScreen = (point: Vector3) => {
      const p = projected.copy(point).project(camera);
      if (p.z > 1) return null;
      return { x: ((p.x + 1) / 2) * width, y: ((1 - p.y) / 2) * height };
    };
    // θ₁ and θ₂ sit just beyond the base edges nearest the viewer, and never
    // leave the canvas.
    const inside = (p: { x: number; y: number } | null) =>
      p && { x: Math.min(width - 8, Math.max(8, p.x)), y: p.y };
    const front = Math.cos(azimuth) >= 0 ? EXTENT : -EXTENT; // z of the near θ₁ edge
    const side = Math.sin(azimuth) >= 0 ? EXTENT : -EXTENT; // x of the near θ₂ edge
    // The labels stay one size, so a small slab keeps them further off.
    const pad = 0.16 * Math.min(1.7, Math.max(1, 420 / width));
    // "loss" goes beside the vertical edge furthest to the left on screen.
    let loss: { x: number; y: number } | null = null;
    for (let corner = 0; corner < 4; corner++) {
      const [x, y] = edgePoint(corner, 0);
      const mid = toScreen(new Vector3(x, (cornerHeights[corner] - BASE) / 2, -y));
      if (mid && (!loss || mid.x < loss.x)) loss = mid;
    }
    callbacks.onLabels({
      theta1: inside(toScreen(new Vector3(0, -BASE, front + Math.sign(front) * pad))),
      theta2: inside(toScreen(new Vector3(side + Math.sign(side) * pad, -BASE, 0))),
      loss: loss && { x: Math.max(12, loss.x - 20), y: loss.y },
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

    const samples = 320;
    let previous = tMin;
    for (let i = 1; i <= samples; i++) {
      const t = tMin + ((tMax - tMin) * i) / samples;
      if (below(at(t))) {
        let lo = previous;
        let hi = t;
        for (let k = 0; k < 18; k++) {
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

  let pointer: { id: number; x: number; y: number; moved: boolean; type: string } | null = null;

  function setHover(hit: [number, number] | null) {
    const show = hit !== null && !morph;
    if (show) placeOnSurface(hover, hit[0], hit[1]);
    if (show || hover.visible) {
      hover.visible = show;
      invalidate();
    }
  }

  function onPointerDown(event: PointerEvent) {
    if (pointer) {
      // A second finger: this is a pinch or a two-finger gesture, not a tap.
      pointer.moved = true;
      return;
    }
    if (event.button !== 0) return;
    pointer = { id: event.pointerId, x: event.clientX, y: event.clientY, moved: false, type: event.pointerType };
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
        setHover(null);
      }
      if (pointer.moved) {
        rotate(-dx * 0.007, pointer.type === "mouse" ? dy * 0.005 : 0);
        pointer.x = event.clientX;
        pointer.y = event.clientY;
      }
      return;
    }
    if (event.pointerType !== "mouse" || pointer) return;
    const hit = pick(event.clientX, event.clientY);
    canvas.style.cursor = hit ? "crosshair" : "grab";
    setHover(hit);
  }

  function endPointer(event: PointerEvent) {
    pointer = null;
    if (canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId);
    canvas.style.cursor = "";
  }

  function onPointerUp(event: PointerEvent) {
    if (!pointer || pointer.id !== event.pointerId) return;
    const wasDrag = pointer.moved;
    const type = pointer.type;
    endPointer(event);
    if (wasDrag) return;
    const hit = pick(event.clientX, event.clientY);
    if (hit) start(hit[0], hit[1]);
    // Touch has no hover to clear it later.
    if (type !== "mouse") setHover(null);
  }

  function onPointerCancel(event: PointerEvent) {
    if (pointer && pointer.id === event.pointerId) endPointer(event);
  }

  function onPointerLeave() {
    if (!pointer) setHover(null);
  }

  canvas.addEventListener("pointerdown", onPointerDown);
  canvas.addEventListener("pointermove", onPointerMove);
  canvas.addEventListener("pointerup", onPointerUp);
  canvas.addEventListener("pointercancel", onPointerCancel);
  canvas.addEventListener("lostpointercapture", onPointerCancel);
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

  function start(x: number, y: number) {
    // A click while a new surface is still rising lands on the finished one.
    if (morph) {
      const held = morph.trace;
      finishMorph();
      traces.splice(traces.indexOf(held), 1);
      disposeTrace(held);
    }
    addTrace(x, y);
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

  function render() {
    updateLabels();
    renderer.render(scene, camera);
  }

  function tick(now: number) {
    frame = 0;
    // Cap the step so a stalled tab doesn't jump a run to its end.
    const dt = Math.min(Math.max(0, now - last) / 1000, 1 / 20);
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

    if (morph) {
      morph.elapsed += dt;
      const t = Math.min(1, morph.elapsed / MORPH_SECONDS);
      if (t >= 1) finishMorph();
      else {
        const ease = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
        showSlab(morph.to, morph.from, ease);
        placeCamera();
      }
      busy = true;
    } else {
      const current = traces[traces.length - 1];
      if (current && !current.done && !current.held) {
        advance(current, dt);
        busy = busy || !current.done;
      }
    }

    render();
    if (busy) frame = requestAnimationFrame(tick);
  }

  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(host);

  // A change of pixel density (a window dragged to another screen) doesn't
  // resize anything in CSS px, so watch for it separately.
  let densityQuery: MediaQueryList | null = null;
  function watchDensity() {
    densityQuery?.removeEventListener("change", onDensityChange);
    densityQuery = window.matchMedia(`(resolution: ${window.devicePixelRatio || 1}dppx)`);
    densityQuery.addEventListener("change", onDensityChange);
  }
  function onDensityChange() {
    watchDensity();
    resize();
  }
  watchDensity();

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
    cancelAnimationFrame(frame);
    frame = 0;
  }
  function onContextRestored() {
    invalidate();
  }
  canvas.addEventListener("webglcontextlost", onContextLost);
  canvas.addEventListener("webglcontextrestored", onContextRestored);

  showSlab(slabData(terrain));
  resize();
  addTrace(...showcaseStart(terrain));

  return {
    start,
    startRandom: () => start(...randomStart(terrain)),
    setTerrain(next) {
      const from = currentSlab();
      if (morph) {
        traces.splice(traces.indexOf(morph.trace), 1);
        disposeTrace(morph.trace);
        morph = null;
      }
      terrain = next;
      while (traces.length) disposeTrace(traces.pop()!);
      setHover(null);
      const to = slabData(terrain);
      if (reducedMotion) {
        showSlab(to);
        placeCamera();
        addTrace(...showcaseStart(terrain));
        return;
      }
      // The new ground rises out of the old; its run starts once it's up.
      const trace = addTrace(...showcaseStart(terrain), { held: true });
      morph = { from, to, elapsed: 0, trace };
      invalidate();
    },
    rotate,
    dispose() {
      cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      intersection.disconnect();
      densityQuery?.removeEventListener("change", onDensityChange);
      canvas.removeEventListener("pointerdown", onPointerDown);
      canvas.removeEventListener("pointermove", onPointerMove);
      canvas.removeEventListener("pointerup", onPointerUp);
      canvas.removeEventListener("pointercancel", onPointerCancel);
      canvas.removeEventListener("lostpointercapture", onPointerCancel);
      canvas.removeEventListener("pointerleave", onPointerLeave);
      canvas.removeEventListener("webglcontextlost", onContextLost);
      canvas.removeEventListener("webglcontextrestored", onContextRestored);
      while (traces.length) disposeTrace(traces.pop()!);
      top.dispose();
      walls.forEach((geometry) => geometry.dispose());
      for (const line of [rimLine, baseLine, ...cornerLines]) line.geometry.dispose();
      lineMaterials.forEach((material) => material.dispose());
      topMaterial.dispose();
      wallMaterial.dispose();
      ballGeometry.dispose();
      ballOutlineGeometry.dispose();
      ballOutlineMaterial.dispose();
      ringGeometry.dispose();
      (hover.material as MeshBasicMaterial).dispose();
      renderer.dispose();
      // Give the context back now rather than at garbage collection, or a
      // few client-side visits to the home page pile up live contexts until
      // the browser starts killing the oldest.
      context.getExtension("WEBGL_lose_context")?.loseContext();
      canvas.remove();
    },
  };
}
