import { EXTENT, descend, randomStart, type Optimizer, type Terrain } from "@/lib/terrain";

/*
 * A loss surface drawn as flat SVG: the same block diagram as the home page
 * figure, but as hidden-line ridge profiles under a fixed orthographic view.
 * Used where WebGL isn't available, namely the Open Graph card.
 */

const HEIGHT = 0.72;
const BASE = 0.2;

export type BlockDiagram = {
  width: number;
  height: number;
  /**
   * Ridge profiles, back to front: `fill` is the profile closed down to the
   * base (painted in paper to hide what lies behind it), `line` the profile.
   */
  slices: { fill: string; line: string }[];
  /** The front walls' outline. */
  walls: string[];
  paths: Record<Optimizer, string>;
  starts: [number, number];
  ends: Record<Optimizer, [number, number]>;
};

export function blockDiagram(
  terrain: Terrain,
  { azimuth = -0.62, elevation = 0.56, scale = 200, slices: count = 34, samples = 90 } = {},
): BlockDiagram {
  const right = [Math.cos(azimuth), 0, -Math.sin(azimuth)];
  const up = [
    -Math.sin(elevation) * Math.sin(azimuth),
    Math.cos(elevation),
    -Math.sin(elevation) * Math.cos(azimuth),
  ];
  // World point (θ₁, height, θ₂) → unscaled screen (u, v), y down.
  const project = (t1: number, h: number, t2: number): [number, number] => {
    const p = [t1, h, -t2];
    return [
      p[0] * right[0] + p[1] * right[1] + p[2] * right[2],
      -(p[0] * up[0] + p[1] * up[1] + p[2] * up[2]),
    ];
  };

  // Bounds, from the slab's eight corners.
  let minU = Infinity;
  let maxU = -Infinity;
  let minV = Infinity;
  let maxV = -Infinity;
  for (const a of [-EXTENT, EXTENT]) {
    for (const b of [-EXTENT, EXTENT]) {
      for (const h of [-BASE, HEIGHT]) {
        const [u, v] = project(a, h, b);
        minU = Math.min(minU, u);
        maxU = Math.max(maxU, u);
        minV = Math.min(minV, v);
        maxV = Math.max(maxV, v);
      }
    }
  }
  const at = (t1: number, h: number, t2: number) => {
    const [u, v] = project(t1, h, t2);
    return [(u - minU) * scale, (v - minV) * scale] as [number, number];
  };
  const fmt = ([x, y]: [number, number]) => `${x.toFixed(1)} ${y.toFixed(1)}`;
  const height = (t1: number, t2: number) => terrain.loss(t1, t2) * HEIGHT;

  // Profiles along θ₁ at fixed θ₂, far (θ₂ = 1) to near (θ₂ = −1) for this
  // azimuth; each is filled so it hides whatever lies behind it.
  const slices: BlockDiagram["slices"] = [];
  for (let k = 0; k <= count; k++) {
    const t2 = EXTENT - (2 * EXTENT * k) / count;
    let line = "";
    for (let i = 0; i <= samples; i++) {
      const t1 = -EXTENT + (2 * EXTENT * i) / samples;
      line += `${i === 0 ? "M" : "L"}${fmt(at(t1, height(t1, t2), t2))}`;
    }
    const fill = `${line}L${fmt(at(EXTENT, -BASE, t2))}L${fmt(at(-EXTENT, -BASE, t2))}Z`;
    slices.push({ fill, line });
  }

  // The two walls facing the viewer (it stands off the θ₁ = −1, θ₂ = −1
  // corner): their outlines, drawn over the slices.
  const wall = (points: [number, number][]) =>
    points.map((p, i) => `${i === 0 ? "M" : "L"}${fmt(p)}`).join("") + "Z";
  const front: [number, number][] = [];
  const side: [number, number][] = [];
  for (let i = 0; i <= samples; i++) {
    const s = -EXTENT + (2 * EXTENT * i) / samples;
    front.push(at(s, height(s, -EXTENT), -EXTENT));
    side.push(at(-EXTENT, height(-EXTENT, s), s));
  }
  front.push(at(EXTENT, -BASE, -EXTENT), at(-EXTENT, -BASE, -EXTENT));
  side.push(at(-EXTENT, -BASE, EXTENT), at(-EXTENT, -BASE, -EXTENT));

  const [x0, y0] = randomStart(terrain, seededRandom(terrain.seed));
  const paths = {} as Record<Optimizer, string>;
  const ends = {} as Record<Optimizer, [number, number]>;
  for (const optimizer of ["adam", "sgd"] as Optimizer[]) {
    const run = descend(terrain, optimizer, x0, y0);
    let d = "";
    for (let i = 0; i <= run.steps; i++) {
      const p = at(run.points[i * 3], run.points[i * 3 + 2] * HEIGHT, run.points[i * 3 + 1]);
      d += `${i === 0 ? "M" : "L"}${fmt(p)}`;
    }
    paths[optimizer] = d;
    const last = run.steps * 3;
    ends[optimizer] = at(run.points[last], run.points[last + 2] * HEIGHT, run.points[last + 1]);
  }

  return {
    width: (maxU - minU) * scale,
    height: (maxV - minV) * scale,
    slices,
    walls: [wall(front), wall(side)],
    paths,
    starts: at(x0, height(x0, y0), y0),
    ends,
  };
}

function seededRandom(seed: number) {
  let a = seed ^ 0x9e3779b9;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
