"use client";

import { useEffect, useRef } from "react";

/*
 * The page's backdrop: a small pixel-art orrery drawn behind everything on a
 * low-resolution canvas and scaled up without smoothing, so every "pixel" is
 * a crisp square a few screen pixels wide. Planets are shaded with an ordered
 * dither, lit from the side facing their sun, and travel their orbits at
 * Kepler's rate (inner ones quicker), slowly enough to feel still at a
 * glance.
 *
 * It redraws about fifteen times a second, never while the tab is hidden,
 * and not at all (one still frame) for visitors who prefer reduced motion.
 */

/** Size of one art pixel, in CSS px. */
const CELL = 3;
const FPS = 15;

// Colours as [r, g, b, alpha 0–255]; the canvas sits over the page's paper.
type Rgba = readonly [number, number, number, number];
const ORBIT: Rgba = [64, 98, 140, 120];
const BODY: Rgba = [40, 92, 150, 190];
const BODY_RIM: Rgba = [40, 92, 150, 95];
const SUN: Rgba = [214, 120, 40, 200];
const STAR: Rgba = [60, 80, 110, 150];

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
const bayer = (x: number, y: number) => BAYER[((y & 3) << 2) | (x & 3)];

type Planet = {
  orbit: number; // index into the system's orbits
  radius: number; // px
  phase: number;
  ring?: boolean;
  moon?: { distance: number; radius: number; period: number; phase: number };
};

type Star = { x: number; y: number; plus: boolean; period: number; phase: number };

type Layout = {
  sun: { x: number; y: number; radius: number };
  orbits: number[]; // semi-major axes, px
  tilt: number;
  flatten: number;
  giant: { x: number; y: number; radius: number };
};

function layoutFor(width: number, height: number): Layout {
  if (width >= 1024) {
    const scale = Math.min(1.15, width / 1440);
    return {
      sun: { x: width - Math.max(150, (width - 864) / 2.4), y: height * 0.3, radius: 13 * scale },
      orbits: [62, 118, 190, 285, 410, 560].map((r) => r * scale),
      tilt: -0.2,
      flatten: 0.33,
      giant: { x: Math.max(40, (width - 864) / 2 - 190), y: height * 0.8, radius: 46 * scale },
    };
  }
  // Phones and tablets: the system tucks into the top corner, mostly off the
  // page, and the giant sits low on the far edge, nearly out of frame.
  const scale = Math.min(0.85, Math.max(0.55, width / 900));
  return {
    sun: { x: width - 18, y: 26, radius: 10 },
    orbits: [62, 118, 190, 285, 410, 560].map((r) => r * scale),
    tilt: -0.42,
    flatten: 0.36,
    giant: { x: -26, y: height * 0.9, radius: 40 },
  };
}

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

const PLANETS: Planet[] = [
  { orbit: 0, radius: 6, phase: 0.6 },
  { orbit: 1, radius: 10, phase: 2.4, moon: { distance: 21, radius: 3, period: 14, phase: 0 } },
  { orbit: 2, radius: 8, phase: 4.6 },
  { orbit: 3, radius: 15, phase: 1.2, ring: true },
  { orbit: 5, radius: 12, phase: 3.5 },
];

/** Orbital period, in seconds, of an orbit with semi-major axis r (px). */
const period = (r: number) => 75 * Math.pow(r / 118, 1.5);

export function Cosmos() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let cols = 0;
    let rows = 0;
    let image: ImageData;
    let pixels: Uint32Array;
    let layout: Layout;
    let stars: Star[] = [];
    let scaleW = 1;

    const pack = ([r, g, b, a]: Rgba, alpha = 1) =>
      ((Math.round(a * alpha) << 24) | (b << 16) | (g << 8) | r) >>> 0;
    const colors = {
      orbit: pack(ORBIT),
      body: pack(BODY),
      rim: pack(BODY_RIM),
      sun: pack(SUN),
      sunHalo: pack(SUN, 0.55),
      star: pack(STAR),
      starFaint: pack(STAR, 0.5),
    };

    function plot(x: number, y: number, color: number) {
      x = Math.round(x);
      y = Math.round(y);
      if (x < 0 || y < 0 || x >= cols || y >= rows) return;
      pixels[y * cols + x] = color;
    }

    function resize() {
      const width = window.innerWidth;
      const height = window.innerHeight;
      cols = Math.ceil(width / CELL);
      rows = Math.ceil(height / CELL);
      canvas!.width = cols;
      canvas!.height = rows;
      canvas!.style.width = `${cols * CELL}px`;
      canvas!.style.height = `${rows * CELL}px`;
      image = context!.createImageData(cols, rows);
      pixels = new Uint32Array(image.data.buffer);
      layout = layoutFor(width, height);
      scaleW = width;

      // Stars: about one per 7,000 px², the same field for a given size.
      const random = seeded(0x51a7);
      stars = Array.from({ length: Math.round((width * height) / 7000) }, () => ({
        x: random() * cols,
        y: random() * rows,
        plus: random() < 0.16,
        period: 3 + random() * 6,
        phase: random() * Math.PI * 2,
      }));
    }

    // Screen position of a body on orbit `r` at angle `angle`, and how far
    // round the back of the sun it is (−1 far, +1 near).
    function onOrbit(r: number, angle: number) {
      const { sun, tilt, flatten } = layout;
      const ex = Math.cos(angle) * r;
      const ey = Math.sin(angle) * r * flatten;
      return {
        x: sun.x + ex * Math.cos(tilt) - ey * Math.sin(tilt),
        y: sun.y + ex * Math.sin(tilt) + ey * Math.cos(tilt),
        depth: Math.sin(angle),
      };
    }

    function drawOrbit(r: number) {
      // A dot every ~3 art pixels along the ellipse.
      const steps = Math.max(24, Math.round((2 * Math.PI * r * 0.7) / (CELL * 3)));
      for (let i = 0; i < steps; i++) {
        const p = onOrbit(r, (i / steps) * Math.PI * 2);
        plot(p.x / CELL, p.y / CELL, colors.orbit);
      }
    }

    // A dithered sphere lit from (lx, ly, lz): dense where lit, thinning into
    // the shadow, with a faint rim so the dark side keeps its outline.
    function drawSphere(cx: number, cy: number, radiusPx: number, light: [number, number, number]) {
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
          const lambert = (i / r) * light[0] + (j / r) * light[1] + nz * light[2];
          const lit = 0.08 + 0.92 * Math.max(0, lambert);
          if (lit > bayer(px, py)) plot(px, py, colors.body);
          else if (d > 1 - 1.2 / r) plot(px, py, colors.rim);
        }
      }
    }

    function lightFrom(x: number, y: number, depth: number): [number, number, number] {
      const dx = layout.sun.x - x;
      const dy = layout.sun.y - y;
      // Bodies behind the sun are lit from the front, in front of it from behind.
      const dz = -depth * Math.hypot(dx, dy) * 0.9;
      const length = Math.hypot(dx, dy, dz) || 1;
      return [dx / length, dy / length, dz / length];
    }

    function drawRing(cx: number, cy: number, radiusPx: number, half: "back" | "front") {
      const rx = (radiusPx * 2.1) / CELL;
      const ry = (radiusPx * 0.55) / CELL;
      const tilt = -0.35;
      const steps = Math.round(rx * 7);
      for (let i = 0; i < steps; i++) {
        const a = (i / steps) * Math.PI * 2;
        const isFront = Math.sin(a) > 0;
        if ((half === "front") !== isFront) continue;
        for (const scale of [1, 0.86]) {
          const ex = Math.cos(a) * rx * scale;
          const ey = Math.sin(a) * ry * scale;
          plot(
            cx / CELL + ex * Math.cos(tilt) - ey * Math.sin(tilt),
            cy / CELL + ex * Math.sin(tilt) + ey * Math.cos(tilt),
            scale === 1 ? colors.body : colors.rim,
          );
        }
      }
    }

    function drawSun(time: number) {
      const { x, y, radius } = layout.sun;
      const r = radius / CELL;
      const span = Math.ceil(r * 2.4);
      // The halo's dither slowly drifts, so the sun seems to shimmer.
      const drift = Math.floor(time * 1.5);
      for (let j = -span; j <= span; j++) {
        for (let i = -span; i <= span; i++) {
          const d = Math.hypot(i, j) / r;
          const px = Math.round(x / CELL + i);
          const py = Math.round(y / CELL + j);
          if (d <= 1) {
            plot(px, py, colors.sun);
          } else if (d < 2.4) {
            const density = Math.pow(1 - (d - 1) / 1.4, 2.2) * 0.75;
            if (density > bayer(px + drift, py + (drift >> 1))) plot(px, py, colors.sunHalo);
          }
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

    function draw(time: number) {
      pixels.fill(0);
      drawStars(time);
      layout.orbits.forEach(drawOrbit);

      // Bodies sorted back to front, so near ones pass in front of the sun.
      const bodies = PLANETS.filter((p) => p.orbit < layout.orbits.length).map((planet) => {
        const r = layout.orbits[planet.orbit];
        const angle = planet.phase + (time / period(r)) * Math.PI * 2;
        const p = onOrbit(r, angle);
        // A touch of perspective: nearer bodies look a little larger.
        const size = planet.radius * (1 + 0.14 * p.depth) * Math.min(1.1, Math.max(0.75, scaleW / 1440));
        return { planet, ...p, size };
      });
      const behind = bodies.filter((b) => b.depth < 0).sort((a, b) => a.depth - b.depth);
      const before = bodies.filter((b) => b.depth >= 0).sort((a, b) => a.depth - b.depth);

      const drawBody = (b: (typeof bodies)[number]) => {
        const light = lightFrom(b.x, b.y, b.depth);
        if (b.planet.ring) drawRing(b.x, b.y, b.size, "back");
        if (b.planet.moon) {
          const { distance, radius, period: moonPeriod, phase } = b.planet.moon;
          const a = phase + (time / moonPeriod) * Math.PI * 2;
          const mx = b.x + Math.cos(a) * distance;
          const my = b.y + Math.sin(a) * distance * 0.45;
          if (Math.sin(a) < 0) drawSphere(mx, my, radius, light);
          drawSphere(b.x, b.y, b.size, light);
          if (Math.sin(a) >= 0) drawSphere(mx, my, radius, light);
        } else {
          drawSphere(b.x, b.y, b.size, light);
        }
        if (b.planet.ring) drawRing(b.x, b.y, b.size, "front");
      };

      behind.forEach(drawBody);
      drawSun(time);
      before.forEach(drawBody);

      // A lone giant on the far side of the page with a moon of its own, lit
      // from the direction of the sun.
      const { giant } = layout;
      const toSun = lightFrom(giant.x, giant.y, 0);
      const moonAngle = (time / 48) * Math.PI * 2 + 1;
      const moon = {
        x: giant.x + Math.cos(moonAngle) * giant.radius * 1.9,
        y: giant.y + Math.sin(moonAngle) * giant.radius * 0.5,
      };
      const giantLight: [number, number, number] = [toSun[0] * 0.8, toSun[1] * 0.8, 0.45];
      if (Math.sin(moonAngle) < 0) drawSphere(moon.x, moon.y, 3, giantLight);
      drawSphere(giant.x, giant.y, giant.radius, giantLight);
      if (Math.sin(moonAngle) >= 0) drawSphere(moon.x, moon.y, 3, giantLight);

      context!.putImageData(image, 0, 0);
    }

    let frame = 0;
    let lastDraw = -Infinity;
    // Starting part-way through the year, so first paint isn't always the
    // same arrangement.
    const epoch = performance.now() - Math.random() * 600_000;

    function loop(now: number) {
      frame = requestAnimationFrame(loop);
      if (now - lastDraw < 1000 / FPS - 2) return;
      lastDraw = now;
      draw((now - epoch) / 1000);
    }

    function start() {
      cancelAnimationFrame(frame);
      if (reducedMotion.matches) {
        draw((performance.now() - epoch) / 1000);
      } else {
        frame = requestAnimationFrame(loop);
      }
    }

    function onResize() {
      resize();
      draw((performance.now() - epoch) / 1000);
    }

    resize();
    start();
    canvas.dataset.ready = "";
    window.addEventListener("resize", onResize);
    reducedMotion.addEventListener("change", start);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", onResize);
      reducedMotion.removeEventListener("change", start);
    };
  }, []);

  return <canvas ref={canvasRef} aria-hidden="true" className="cosmos" />;
}
