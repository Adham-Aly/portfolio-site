"use client";

import { useEffect, useRef } from "react";

/*
 * The site's pixel art, drawn on a low-resolution canvas and scaled up
 * without smoothing, so every "pixel" is a crisp square a few screen pixels
 * wide. Over a faint field of twinkling stars there are two drawings, slow
 * enough to feel still at a glance.
 *
 * A small neural network trains: a forward pass flows through it layer by
 * layer, then gradients flow back in a warmer colour, and after a pause it
 * goes again, its weights a little different each time. With it hangs a lone
 * planet, shaded with an ordered dither, with a moon going round it.
 *
 * On computers all of it is the page's backdrop (`Cosmos`), fixed behind
 * everything, with the two drawings in the left margin. Phones have no margin,
 * and anything recognisable behind the text would get in its way, so there
 * the backdrop is only the stars, and the drawings close the page instead
 * (`CosmosEnd`), clear of the text.
 *
 * It redraws about fifteen times a second, never while the tab is hidden or
 * the drawing is out of view, and not at all (one still frame) for visitors
 * who prefer reduced motion.
 */

/** Size of one art pixel, in CSS px. */
const CELL = 3;
const FPS = 15;

// Colours as [r, g, b, alpha 0–255]; the canvas sits over the page's paper.
type Rgba = readonly [number, number, number, number];
const EDGE: Rgba = [64, 98, 140, 78];
const BODY: Rgba = [40, 92, 150, 190];
const BODY_RIM: Rgba = [40, 92, 150, 95];
const GRADIENT: Rgba = [214, 120, 40, 170];
const STAR: Rgba = [60, 80, 110, 150];

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
const bayer = (x: number, y: number) => BAYER[((y & 3) << 2) | (x & 3)];

type Star = { x: number; y: number; plus: boolean; period: number; phase: number };

/** What a canvas shows, and where, in CSS px. */
type Scene = {
  width: number;
  height: number;
  stars: boolean;
  /** The planet, and the reach of its moon's orbit either side of it. */
  planet: { x: number; y: number; radius: number; orbit: number } | null;
  /** The network's box: its left edge, vertical centre and size. */
  network: { x: number; y: number; width: number; height: number } | null;
};

/** Where the planet is lit from: the upper right, a little towards the viewer. */
const LIGHT = [0.74, -0.3, 0.45] as const;
const MOON_RADIUS = 3;

/** Width of the page's column, in px: `--page` in globals.css. */
const PAGE = 704;

// The backdrop. Where there is a margin, both drawings keep to its left side,
// clear of the page's column.
function backdrop(canvas: HTMLCanvasElement): Scene {
  const width = window.innerWidth;
  // The window at its tallest: on phones it grows as the browser's bars slide
  // away, and the sky shouldn't be drawn anew in the middle of a scroll.
  canvas.style.height = "100lvh";
  const height = Math.max(canvas.offsetHeight, window.innerHeight);
  if (width < 1024) return { width, height, stars: true, planet: null, network: null };

  const margin = (width - PAGE) / 2;
  const radius = 46 * Math.min(1.15, width / 1440);
  return {
    width,
    height,
    stars: true,
    planet: { x: margin * 0.36, y: height * 0.8, radius, orbit: radius * 1.9 },
    network: networkBox(margin, height),
  };
}

// The network sits between the header and the planet, wherever the margin can
// hold it whole, clear of the column (from about 1100 px up).
function networkBox(margin: number, height: number) {
  const w = Math.min(240, Math.max(150, margin * 0.66), margin - 56);
  if (w < 140) return null;
  // A little left of the margin's middle, so the output layer stays clear of
  // the fade over the column.
  const centre = Math.max(w / 2 + 28, margin * 0.42);
  return { x: centre - w / 2, y: Math.max(height * 0.42, 260), width: w, height: w * 0.82 };
}

// The end of the page on phones and upright tablets: the same two drawings
// side by side, the network starting where the text does and the moon's orbit
// reaching to where the text ends.
function end(canvas: HTMLCanvasElement): Scene {
  const { clientWidth: width, clientHeight: height } = canvas.parentElement!;
  // Computers don't have it.
  if (width === 0) return { width, height, stars: false, planet: null, network: null };
  const group = Math.min(width - 40, 390);
  const left = (width - group) / 2;
  const w = group * 0.54;
  const node = nodeRadius(w);
  const radius = group * 0.1;
  const orbit = radius * 1.6;
  return {
    width,
    height,
    stars: false,
    planet: { x: left + group - orbit - MOON_RADIUS, y: height / 2, radius, orbit },
    network: { x: left + node, y: height / 2, width: w, height: w * 0.62 },
  };
}

// The network: layer sizes, and the timing of its cycle, in seconds.
const LAYERS = [3, 4, 4, 2];
const HOPS = LAYERS.length - 1;
/** Radius of a node in a network `width` wide, in px. */
const nodeRadius = (width: number) => Math.max(2.5 * CELL, width / 21);
const LEAD = 1.2; // from a layer lighting up to its signals setting off
const HOP = 3.4;
const HOLD = 2.6; // between the forward and backward passes
const REST = 4.5; // after the backward pass, before the next forward one
const BACKWARD = LEAD + HOPS * HOP + HOLD; // when the backward pass starts
const CYCLE = BACKWARD + LEAD + HOPS * HOP + REST;

/** When the forward pass sets off along the hop out of `layer`. */
const forwardHop = (layer: number) => LEAD + layer * HOP;
/** When the backward pass sets off along the hop into `layer`. */
const backwardHop = (layer: number) => BACKWARD + LEAD + (HOPS - 1 - layer) * HOP;
// A signal's head reaches the far node about three quarters of the way
// through its hop (the rest is its tail draining in).
const ARRIVAL = 0.75 * HOP;
const forwardArrival = (layer: number) => (layer === 0 ? 0 : forwardHop(layer - 1) + ARRIVAL);
const backwardArrival = (layer: number) =>
  layer === HOPS ? BACKWARD : backwardHop(layer) + ARRIVAL;

// Pseudo-random numbers from a fixed seed, so the sky is the same every visit
// and between server and client (only the client ever draws it, but a
// reload shouldn't reshuffle the stars).
function seeded(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** The backdrop, fixed behind every page. */
export function Cosmos() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => animate(ref.current!, backdrop), []);
  return <canvas ref={ref} aria-hidden="true" className="cosmos" />;
}

/** The drawings at the end of every page, on phones and upright tablets. */
export function CosmosEnd() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => animate(ref.current!, end), []);
  return (
    <div aria-hidden="true" className="cosmos-end">
      <canvas ref={ref} />
    </div>
  );
}

/**
 * Keeps `canvas` drawn with the scene that `compose` lays out, which it does
 * again whenever the window is resized. Returns how to stop.
 */
function animate(canvas: HTMLCanvasElement, compose: (canvas: HTMLCanvasElement) => Scene) {
  const context = canvas.getContext("2d");
  if (!context) return;

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let cols = 0;
  let rows = 0;
  let image: ImageData;
  let pixels: Uint32Array;
  let scene: Scene;
  let stars: Star[] = [];

  const pack = ([r, g, b, a]: Rgba, alpha = 1) =>
    ((Math.round(a * alpha) << 24) | (b << 16) | (g << 8) | r) >>> 0;
  const colors = {
    body: pack(BODY),
    rim: pack(BODY_RIM),
    star: pack(STAR),
    starFaint: pack(STAR, 0.5),
    edge: pack(EDGE),
    grad: pack(GRADIENT),
  };

  function plot(x: number, y: number, color: number) {
    x = Math.round(x);
    y = Math.round(y);
    if (x < 0 || y < 0 || x >= cols || y >= rows) return;
    pixels[y * cols + x] = color;
  }

  function resize() {
    scene = compose(canvas);
    const { width, height } = scene;
    cols = Math.max(1, Math.ceil(width / CELL));
    rows = Math.max(1, Math.ceil(height / CELL));
    canvas.width = cols;
    canvas.height = rows;
    canvas.style.width = `${cols * CELL}px`;
    canvas.style.height = `${rows * CELL}px`;
    image = context!.createImageData(cols, rows);
    pixels = new Uint32Array(image.data.buffer);

    // Stars: about one per 7,000 px², the same field for a given size.
    const random = seeded(0x51a7);
    stars = Array.from({ length: scene.stars ? Math.round((width * height) / 7000) : 0 }, () => ({
      x: random() * cols,
      y: random() * rows,
      plus: random() < 0.16,
      period: 3 + random() * 6,
      phase: random() * Math.PI * 2,
    }));
  }

  // A dithered sphere: dense where lit, thinning into the shadow, with a
  // faint rim so the dark side keeps its outline.
  function drawSphere(cx: number, cy: number, radiusPx: number) {
    const r = Math.max(1.5, radiusPx / CELL);
    const x0 = cx / CELL;
    const y0 = cy / CELL;
    const span = Math.ceil(r);
    for (let j = -span; j <= span; j++) {
      for (let i = -span; i <= span; i++) {
        const d = Math.hypot(i, j) / r;
        if (d > 1) continue;
        const px = Math.round(x0 + i);
        const py = Math.round(y0 + j);
        const nz = Math.sqrt(Math.max(0, 1 - d * d));
        const lambert = (i / r) * LIGHT[0] + (j / r) * LIGHT[1] + nz * LIGHT[2];
        const lit = 0.08 + 0.92 * Math.max(0, lambert);
        if (lit > bayer(px, py)) plot(px, py, colors.body);
        else if (d > 1 - 1.2 / r) plot(px, py, colors.rim);
      }
    }
  }

  function drawStars(time: number) {
    for (const star of stars) {
      const twinkle = 0.5 + 0.5 * Math.sin(star.phase + (time * Math.PI * 2) / star.period);
      if (twinkle < 0.18) continue;
      const color = twinkle > 0.6 ? colors.star : colors.starFaint;
      plot(star.x, star.y, color);
      if (star.plus && twinkle > 0.55) {
        plot(star.x - 1, star.y, colors.starFaint);
        plot(star.x + 1, star.y, colors.starFaint);
        plot(star.x, star.y - 1, colors.starFaint);
        plot(star.x, star.y + 1, colors.starFaint);
      }
    }
  }

  // How lit a node is (0–1) `since` seconds after a pass reached it: a short
  // rise, then a long, slow fade.
  function glow(since: number) {
    if (since < 0) return 0;
    if (since < 0.8) return since / 0.8;
    return Math.exp(-(since - 0.8) / 5);
  }

  // A signal on its way along an edge: a short dithered streak whose head
  // runs from (x0, y0) to (x1, y1) as `progress` goes 0 → 1, with its tail
  // draining into the far end.
  function drawSignal(
    x0: number,
    y0: number,
    x1: number,
    y1: number,
    progress: number,
    strength: number,
    color: number,
  ) {
    const tail = 7;
    const length = Math.hypot(x1 - x0, y1 - y0);
    const head = progress * (length + tail);
    for (let s = Math.max(0, Math.floor(head - tail)); s <= Math.min(length, head); s++) {
      const px = Math.round(x0 + ((x1 - x0) * s) / length);
      const py = Math.round(y0 + ((y1 - y0) * s) / length);
      const density = strength * Math.pow(1 - (head - s) / tail, 1.4);
      if (density > bayer(px, py)) plot(px, py, color);
    }
  }

  // A node: a faint ring, filled in dither as each pass lights it. The
  // gradient's dither fills in over the forward pass's, so one colour gives
  // way to the other a pixel at a time.
  function drawNode(cx: number, cy: number, r: number, forward: number, backward: number) {
    const span = Math.ceil(r);
    for (let j = -span; j <= span; j++) {
      for (let i = -span; i <= span; i++) {
        const d = Math.hypot(i, j) / r;
        if (d > 1) continue;
        const px = Math.round(cx + i);
        const py = Math.round(cy + j);
        const threshold = bayer(px, py);
        if (backward * 0.9 > threshold) plot(px, py, colors.grad);
        else if (forward * 0.85 > threshold) plot(px, py, colors.body);
        else if (d > 1 - 1.2 / r) plot(px, py, colors.rim);
      }
    }
  }

  function drawNetwork(time: number) {
    const box = scene.network;
    if (!box) return;
    const cycle = Math.floor(time / CYCLE);
    const t = time - cycle * CYCLE;
    // How strongly a node fires, or how large its gradient is, in a given
    // cycle: different every time, the same whenever it's asked.
    const strength = (n: number, node: number, kind: number) =>
      seeded(((n * 64 + node) << 1) + kind + 0x6e7)();
    const r = nodeRadius(box.width) / CELL;
    const gap = box.width / HOPS / CELL;
    const pitch = box.height / (Math.max(...LAYERS) - 1) / CELL;

    let index = 0;
    const nodes = LAYERS.map((count, layer) =>
      Array.from({ length: count }, (_, i) => {
        const id = index++;
        // A node can still be fading from the last cycle as this one starts.
        const lit = (at: number, kind: number) =>
          Math.max(
            (0.4 + 0.6 * strength(cycle, id, kind)) * glow(t - at),
            (0.4 + 0.6 * strength(cycle - 1, id, kind)) * glow(t + CYCLE - at),
          );
        return {
          x: box.x / CELL + layer * gap,
          y: box.y / CELL + (i - (count - 1) / 2) * pitch,
          forward: lit(forwardArrival(layer), 0),
          backward: lit(backwardArrival(layer), 1),
        };
      }),
    );

    const weights = seeded(0x3e1 + cycle);
    for (let layer = 0; layer < HOPS; layer++) {
      // How far each pass has got along this hop (outside 0–1: not on it).
      const forward = (t - forwardHop(layer)) / HOP;
      const backward = (t - backwardHop(layer)) / HOP;
      for (const a of nodes[layer]) {
        for (const b of nodes[layer + 1]) {
          const weight = 0.35 + 0.65 * weights();
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const length = Math.hypot(dx, dy);
          // From rim to rim, a pixel clear of each node.
          const inset = (r + 1) / length;
          const x0 = a.x + dx * inset;
          const y0 = a.y + dy * inset;
          const x1 = b.x - dx * inset;
          const y1 = b.y - dy * inset;
          // A dot every 3 art pixels.
          const steps = Math.floor((length - 2 * (r + 1)) / 3);
          for (let i = 0; i <= steps; i++) {
            plot(x0 + ((x1 - x0) * i) / steps, y0 + ((y1 - y0) * i) / steps, colors.edge);
          }
          if (forward > 0 && forward < 1) {
            drawSignal(x0, y0, x1, y1, forward, weight, colors.body);
          }
          if (backward > 0 && backward < 1) {
            drawSignal(x1, y1, x0, y0, backward, weight, colors.grad);
          }
        }
      }
    }

    for (const layer of nodes) {
      for (const node of layer) drawNode(node.x, node.y, r, node.forward, node.backward);
    }
  }

  function drawPlanet(time: number) {
    if (!scene.planet) return;
    const { x, y, radius, orbit } = scene.planet;
    const angle = (time / 48) * Math.PI * 2 + 1;
    const moonX = x + Math.cos(angle) * orbit;
    const moonY = y + Math.sin(angle) * radius * 0.5;
    const inFront = Math.sin(angle) >= 0;
    if (!inFront) drawSphere(moonX, moonY, MOON_RADIUS);
    drawSphere(x, y, radius);
    if (inFront) drawSphere(moonX, moonY, MOON_RADIUS);
  }

  function draw(time: number) {
    pixels.fill(0);
    drawStars(time);
    drawNetwork(time);
    drawPlanet(time);
    context!.putImageData(image, 0, 0);
  }

  let frame = 0;
  let lastDraw = -Infinity;
  let inView = false;
  // Starting at a random moment, so first paint isn't always the same
  // arrangement.
  const epoch = performance.now() - Math.random() * 600_000;
  const drawNow = () => draw((performance.now() - epoch) / 1000);

  function loop(now: number) {
    frame = requestAnimationFrame(loop);
    if (now - lastDraw < 1000 / FPS - 2) return;
    lastDraw = now;
    draw((now - epoch) / 1000);
  }

  function start() {
    cancelAnimationFrame(frame);
    if (reducedMotion.matches) drawNow();
    else if (inView) frame = requestAnimationFrame(loop);
  }

  function onResize() {
    resize();
    drawNow();
  }

  const view = new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    start();
  });

  onResize();
  view.observe(canvas);
  canvas.dataset.ready = "";
  window.addEventListener("resize", onResize);
  reducedMotion.addEventListener("change", start);

  return () => {
    cancelAnimationFrame(frame);
    view.disconnect();
    window.removeEventListener("resize", onResize);
    reducedMotion.removeEventListener("change", start);
  };
}
