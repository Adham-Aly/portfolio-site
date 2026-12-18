import { BEDROCK, INK, PAPER, depthColor } from "@/lib/landscape-palette";
import { EXTENT, descend, randomStart, type Optimizer, type Run, type Surface, type Terrain } from "@/lib/terrain";

/*
 * A loss surface drawn as flat SVG: the same block diagram as the home page
 * figure, but as hidden-line ridge profiles under a fixed orthographic view.
 * Used where WebGL isn't available: the Open Graph card, and the home page
 * and the Gradient Descent post when the browser can't run the live figure.
 */

const HEIGHT = 0.72;
const BASE = 0.2;

/** A surface with nothing on it yet. */
export type Block = {
  width: number;
  height: number;
  /**
   * Ridge profiles, back to front: `fill` is the profile closed down to the
   * base (painted in paper to hide what lies behind it), `lines` the profile,
   * in runs coloured by depth (grey on high ground, reddening in the basins,
   * like the live figure's tint).
   */
  slices: { fill: string; lines: { d: string; color: string }[] }[];
  /** The front walls' outline. */
  walls: string[];
  /**
   * The front walls' strata, as in the live figure: a washed-back band of
   * the depth tint for each quarter of the loss range, stone below loss 0,
   * and a line where each band meets the next.
   */
  strata: { fills: { d: string; color: string }[]; lines: string[] };
  /** Where a point on the surface is on the drawing. */
  place: (t1: number, t2: number) => [number, number];
};

/** A surface with Adam and SGD descending it. */
export type BlockDiagram = Block & {
  paths: Record<Optimizer, string>;
  starts: [number, number];
  ends: Record<Optimizer, [number, number]>;
  runs: Record<Optimizer, Run>;
};

/** A point, as it goes into an SVG path. */
export const fmt = ([x, y]: [number, number]) => `${x.toFixed(1)} ${y.toFixed(1)}`;

// A profile's stroke for a given loss: the ink line on high ground, blending
// into a deepened version of the depth tint in the basins.
function strokeFor(loss: number) {
  const mix = (a: string, b: string, t: number) => {
    const pa = parseInt(a.slice(1), 16);
    const pb = parseInt(b.slice(1), 16);
    return `#${[16, 8, 0]
      .map((shift) => {
        const va = (pa >> shift) & 255;
        const vb = (pb >> shift) & 255;
        return Math.round(va + (vb - va) * t).toString(16).padStart(2, "0");
      })
      .join("")}`;
  };
  const grey = mix(PAPER, INK, 0.42);
  const red = mix(depthColor(Math.max(0, loss - 0.06)), INK, 0.12);
  const t = Math.min(1, Math.max(0, (0.55 - loss) / 0.55));
  return mix(grey, red, t * t * (3 - 2 * t));
}

type View = { azimuth?: number; elevation?: number; scale?: number; slices?: number; samples?: number };

export function block(
  surface: Surface,
  {
    azimuth = -0.62,
    elevation = 0.62,
    scale = 200,
    slices: count = 34,
    samples = 90,
  }: View = {},
): Block {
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
  const height = (t1: number, t2: number) => surface.loss(t1, t2) * HEIGHT;

  // Profiles along θ₁ at fixed θ₂, far (θ₂ = 1) to near (θ₂ = −1) for this
  // azimuth; each is filled so it hides whatever lies behind it.
  const slices: BlockDiagram["slices"] = [];
  for (let k = 0; k <= count; k++) {
    const t2 = EXTENT - (2 * EXTENT * k) / count;
    let outline = "";
    const lines: { d: string; color: string }[] = [];
    let previous: [number, number] | null = null;
    for (let i = 0; i <= samples; i++) {
      const t1 = -EXTENT + (2 * EXTENT * i) / samples;
      const loss = surface.loss(t1, t2);
      const point = at(t1, loss * HEIGHT, t2);
      outline += `${i === 0 ? "M" : "L"}${fmt(point)}`;
      // Runs of one colour, quantised so a profile is a handful of paths.
      const color = strokeFor(Math.round(loss * 20) / 20);
      const run = lines[lines.length - 1];
      if (previous) {
        if (run && run.color === color) run.d += `L${fmt(point)}`;
        else lines.push({ d: `M${fmt(previous)}L${fmt(point)}`, color });
      }
      previous = point;
    }
    const fill = `${outline}L${fmt(at(EXTENT, -BASE, t2))}L${fmt(at(-EXTENT, -BASE, t2))}Z`;
    slices.push({ fill, lines });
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

  // Strata on the same two walls: each band runs from its floor up to its
  // ceiling or the rim, whichever is lower.
  const strata: BlockDiagram["strata"] = { fills: [], lines: [] };
  const faces = [
    (s: number, h: number) => at(s, h, -EXTENT),
    (s: number, h: number) => at(-EXTENT, h, s),
  ];
  const rims = [(s: number) => height(s, -EXTENT), (s: number) => height(-EXTENT, s)];
  const bands: [number, number, string][] = [[-BASE, 0, BEDROCK]];
  for (let k = 0; k < 4; k++) {
    bands.push([(k / 4) * HEIGHT, ((k + 1) / 4) * HEIGHT, washed(depthColor((k + 0.5) / 4))]);
  }
  faces.forEach((face, f) => {
    const sides = Array.from({ length: samples + 1 }, (_, i) => -EXTENT + (2 * EXTENT * i) / samples);
    for (const [floor, ceiling, color] of bands) {
      const top = sides.map((s) => face(s, Math.min(rims[f](s), ceiling)));
      const bottom = sides.map((s) => face(s, Math.min(rims[f](s), floor))).reverse();
      strata.fills.push({ d: wall([...top, ...bottom]), color });
      if (floor > -BASE) {
        strata.lines.push(
          sides
            .filter((s) => rims[f](s) > floor)
            .map((s, i) => `${i === 0 ? "M" : "L"}${fmt(face(s, floor))}`)
            .join(""),
        );
      }
    }
  });

  return {
    width: (maxU - minU) * scale,
    height: (maxV - minV) * scale,
    slices,
    walls: [wall(front), wall(side)],
    strata,
    place: (t1, t2) => at(t1, height(t1, t2), t2),
  };
}

export function blockDiagram(
  terrain: Terrain,
  {
    start,
    ...view
  }: View & {
    /** Where both optimisers set off; a seeded random high point if omitted. */
    start?: [number, number];
  } = {},
): BlockDiagram {
  const drawing = block(terrain, view);
  const { place } = drawing;

  const [x0, y0] = start ?? randomStart(terrain, seededRandom(terrain.seed));
  const paths = {} as Record<Optimizer, string>;
  const ends = {} as Record<Optimizer, [number, number]>;
  const runs = {} as Record<Optimizer, Run>;
  for (const optimizer of ["adam", "sgd"] as Optimizer[]) {
    const run = descend(terrain, optimizer, x0, y0);
    runs[optimizer] = run;
    let d = "";
    for (let i = 0; i <= run.steps; i++) {
      const p = place(run.points[i * 3], run.points[i * 3 + 1]);
      d += `${i === 0 ? "M" : "L"}${fmt(p)}`;
    }
    paths[optimizer] = d;
    const last = run.steps * 3;
    ends[optimizer] = place(run.points[last], run.points[last + 1]);
  }

  return {
    ...drawing,
    paths,
    starts: place(x0, y0),
    ends,
    runs,
  };
}

// The walls' wash: the depth tint most of the way back to paper.
function washed(color: string) {
  const a = parseInt(color.slice(1), 16);
  const b = parseInt(PAPER.slice(1), 16);
  return `#${[16, 8, 0]
    .map((shift) => {
      const va = (a >> shift) & 255;
      const vb = (b >> shift) & 255;
      return Math.round(va + (vb - va) * 0.72).toString(16).padStart(2, "0");
    })
    .join("")}`;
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
