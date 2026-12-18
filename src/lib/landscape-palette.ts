import type { Optimizer } from "@/lib/terrain";

/*
 * Colours for the loss-surface figure, shared by the WebGL scene and the
 * Open Graph card so the two can't drift apart. They mirror the custom
 * properties in globals.css, which neither three.js nor satori can read.
 */

export const PAPER = "#fdfdfb";
export const INK = "#1c1c1a";

/** The posts' colour for gradients, and so for the steps taken along them. */
export const BAND_HIGH = "#24689c";

export const OPTIMIZER_COLORS: Record<Optimizer, string> = {
  adam: "#1f77b4", // matplotlib's C0
  sgd: "#1f7a3a", // matplotlib's C2, deepened to hold up on paper and on the orange tint
};

/**
 * Hypsometric tint by loss: paper on the high ground, warming through cream
 * and amber to a burnt orange in the deepest basin. The pale steps lean
 * yellow rather than peach, so the surface reads as sandstone, not skin, and
 * the ramp spends most of its range on the lowest fifth of the surface, so
 * only the basins are coloured and the rest of the block stays light. SGD is
 * green, not orange, so its path never melts into the basins it ends in.
 */
export const DEPTH_RAMP: readonly (readonly [loss: number, color: string])[] = [
  [0, "#c8611a"],
  [0.08, "#df8a30"],
  [0.2, "#eeb45f"],
  [0.36, "#f6d69e"],
  [0.56, "#faeeda"],
  [0.8, "#fcf8f1"],
  [1, PAPER],
];

/** Below loss 0, on the slab's cut faces: plain warm stone. */
export const BEDROCK = "#ece8e0";

function hexToRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/** The tint for a loss in [0, 1], as a hex colour (used by the OG card). */
export function depthColor(loss: number): string {
  const t = Math.min(1, Math.max(0, loss));
  let i = 0;
  while (i < DEPTH_RAMP.length - 2 && t > DEPTH_RAMP[i + 1][0]) i++;
  const [l0, c0] = DEPTH_RAMP[i];
  const [l1, c1] = DEPTH_RAMP[i + 1];
  const f = (t - l0) / (l1 - l0);
  const a = hexToRgb(c0);
  const b = hexToRgb(c1);
  return `#${a
    .map((v, k) => Math.round(v + (b[k] - v) * f).toString(16).padStart(2, "0"))
    .join("")}`;
}

/** The ramp as GLSL: `vec3 depthRamp(float loss)`, piecewise linear in sRGB. */
export function depthRampGlsl(): string {
  const vec = (hex: string) => {
    const [r, g, b] = hexToRgb(hex).map((v) => (v / 255).toFixed(4));
    return `vec3(${r}, ${g}, ${b})`;
  };
  let body = "";
  for (let i = DEPTH_RAMP.length - 2; i >= 0; i--) {
    const [l0, c0] = DEPTH_RAMP[i];
    const [l1, c1] = DEPTH_RAMP[i + 1];
    body += `  if (t >= ${l0.toFixed(4)}) return mix(${vec(c0)}, ${vec(c1)}, (t - ${l0.toFixed(4)}) / ${(l1 - l0).toFixed(4)});\n`;
  }
  return `vec3 depthRamp(float t) {\n  t = clamp(t, 0.0, 1.0);\n${body}  return ${vec(DEPTH_RAMP[0][1])};\n}\n`;
}
