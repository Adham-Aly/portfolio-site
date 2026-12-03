import "server-only";
import { contours } from "d3-contour";
import { DOMAIN, VIEW, loss } from "@/lib/landscape";

export type ContourLevel = {
  d: string;
  // Every fifth line is drawn heavier, like the index contours on a map.
  index: boolean;
  // 0 at the lowest level, 1 at the highest.
  depth: number;
};

const COLS = 96;
const ROWS = 72;
const LEVELS = 24;
// Points closer than this (in VIEW units) to the simplified line are dropped.
const TOLERANCE = 0.35;

type Point = [number, number];

// Ramer–Douglas–Peucker: keeps the shape, drops near-collinear points.
function simplify(points: Point[], tolerance: number): Point[] {
  if (points.length < 3) return points;
  const keep = new Uint8Array(points.length);
  keep[0] = keep[points.length - 1] = 1;
  const stack: [number, number][] = [[0, points.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop()!;
    const [ax, ay] = points[a];
    const [bx, by] = points[b];
    const len = Math.hypot(bx - ax, by - ay);
    let worst = -1;
    let worstDistance = tolerance;
    for (let i = a + 1; i < b; i++) {
      const [px, py] = points[i];
      // A closed ring starts and ends on the same point; measure from it.
      const distance =
        len === 0
          ? Math.hypot(px - ax, py - ay)
          : Math.abs((bx - ax) * (ay - py) - (ax - px) * (by - ay)) / len;
      if (distance > worstDistance) {
        worst = i;
        worstDistance = distance;
      }
    }
    if (worst !== -1) {
      keep[worst] = 1;
      stack.push([a, worst], [worst, b]);
    }
  }
  return points.filter((_, i) => keep[i]);
}

// d3-contour closes every ring, running it along the edge of the grid where a
// level leaves the plot. Those edge runs aren't contour lines, so each ring is
// cut into the open pieces between them.
function openPieces(ring: Point[]): { points: Point[]; closed: boolean }[] {
  const onEdge = ([x, y]: Point) => x <= 0 || x >= COLS || y <= 0 || y >= ROWS;
  const edgeSegment = (a: Point, b: Point) =>
    onEdge(a) && onEdge(b) && (a[0] === b[0] || a[1] === b[1]);

  const n = ring.length - 1; // the last point repeats the first
  const cut = ring.slice(0, n).map((point, i) => edgeSegment(point, ring[i + 1]));
  const firstCut = cut.indexOf(true);
  if (firstCut === -1) return [{ points: ring, closed: true }];

  // Walk once around the ring starting just after an edge run.
  const pieces: { points: Point[]; closed: boolean }[] = [];
  let current: Point[] = [];
  for (let k = 1; k <= n; k++) {
    const i = (firstCut + k) % n;
    if (cut[i]) {
      if (current.length) current.push(ring[i]);
      if (current.length >= 2) pieces.push({ points: current, closed: false });
      current = [];
    } else {
      if (!current.length) current.push(ring[i]);
      current.push(ring[i + 1]);
    }
  }
  if (current.length >= 2) pieces.push({ points: current, closed: false });
  return pieces;
}

// Relative path commands in whole tenths of a unit keep the markup compact.
function encode({ points: raw, closed }: { points: Point[]; closed: boolean }): string {
  const scaleX = VIEW.width / COLS;
  const scaleY = VIEW.height / ROWS;
  const points = simplify(
    raw.map(([x, y]) => [x * scaleX, y * scaleY] as Point),
    TOLERANCE,
  );
  if (points.length < 2 || (closed && points.length < 3)) return "";
  // Slivers where a level just clips a corner of the plot read as stray dots.
  let length = 0;
  for (let i = 1; i < points.length; i++) {
    length += Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]);
  }
  if (length < 4) return "";
  let previousX = Math.round(points[0][0] * 10);
  let previousY = Math.round(points[0][1] * 10);
  let out = `M${previousX / 10} ${previousY / 10}l`;
  let first = true;
  for (let i = 1; i < points.length; i++) {
    const x = Math.round(points[i][0] * 10);
    const y = Math.round(points[i][1] * 10);
    const dx = (x - previousX) / 10;
    const dy = (y - previousY) / 10;
    if (dx === 0 && dy === 0) continue;
    out += `${!first && dx >= 0 ? " " : ""}${dx}${dy >= 0 ? " " : ""}${dy}`;
    first = false;
    previousX = x;
    previousY = y;
  }
  return closed ? `${out}z` : out;
}

let cached: ContourLevel[] | undefined;

/** Contour lines of the loss surface, ready to drop into an SVG. */
export function getContours(): ContourLevel[] {
  if (cached) return cached;

  const values = new Float64Array(COLS * ROWS);
  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < COLS; col++) {
      const x = DOMAIN.x0 + ((col + 0.5) / COLS) * (DOMAIN.x1 - DOMAIN.x0);
      const y = DOMAIN.y1 - ((row + 0.5) / ROWS) * (DOMAIN.y1 - DOMAIN.y0);
      values[row * COLS + col] = loss(x, y);
    }
  }

  let min = Infinity;
  let max = -Infinity;
  for (const value of values) {
    min = Math.min(min, value);
    max = Math.max(max, value);
  }

  // Levels are spaced on a square-root scale so the basins, where the
  // interesting motion happens, get more lines than the steep rim.
  const thresholds = Array.from({ length: LEVELS }, (_, i) => {
    const t = (i + 0.5) / LEVELS;
    return min + (max - min) * t * t;
  });

  cached = contours()
    .size([COLS, ROWS])
    .thresholds(thresholds)(Array.from(values))
    .map((level, i) => ({
      d: level.coordinates
        .flatMap((polygon) => polygon.flatMap((ring) => openPieces(ring as Point[])))
        .map(encode)
        .join(""),
      index: i % 5 === 4,
      depth: i / (LEVELS - 1),
    }))
    .filter((level) => level.d.length > 0);

  return cached;
}
