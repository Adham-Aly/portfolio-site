import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { getContours } from "@/lib/contours";
import { DEFAULT_START, VIEW, descend } from "@/lib/landscape";
import { ogImageAlt, ogImageSize } from "@/lib/seo";
import { siteConfig } from "@/lib/site";

// Shared with the metadata in src/lib/seo.ts so the card's real dimensions and
// the og:image tags describing it cannot disagree.
export const alt = ogImageAlt;
export const size = ogImageSize;
export const contentType = "image/png";

// The dark palette, duplicated from globals.css because satori resolves
// styles at build time and never sees the stylesheet's custom properties.
const background = "#0d0e10";
const panel = "#121316";
const line = "#26282d";
const foreground = "#ecebe6";
const muted = "#9b9a94";
const accent = "#ff7a45";
const contour = "#e9e7e1";

export default async function Image() {
  // process.cwd() is the project root. Read at build time, since this route is
  // prerendered to a static PNG.
  const fonts = join(process.cwd(), "assets/fonts");
  const [serif, sans, mono] = await Promise.all([
    readFile(join(fonts, "Newsreader-Display-Regular.woff")),
    readFile(join(fonts, "InstrumentSans-Regular.woff")),
    readFile(join(fonts, "JetBrainsMono-Regular.woff")),
  ]);

  const run = descend(...DEFAULT_START);
  const plotWidth = 460;
  const plotHeight = (plotWidth * VIEW.height) / VIEW.width;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "0 72px",
          background,
          color: foreground,
          fontFamily: "Instrument Sans",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", width: 560 }}>
          <div style={{ fontFamily: "Newsreader", fontSize: 92, lineHeight: 1, letterSpacing: -2 }}>
            {siteConfig.name}
          </div>
          <div style={{ marginTop: 30, fontSize: 27, lineHeight: 1.5, color: muted }}>
            {siteConfig.tagline}
          </div>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              marginTop: 40,
              fontFamily: "JetBrains Mono",
              fontSize: 20,
              color: muted,
            }}
          >
            <div
              style={{ width: 10, height: 10, borderRadius: 10, background: accent, marginRight: 14 }}
            />
            {siteConfig.url.replace(/^https?:\/\//, "")}
          </div>
        </div>

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            border: `1px solid ${line}`,
            borderRadius: 24,
            background: panel,
            overflow: "hidden",
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              padding: "14px 20px",
              borderBottom: `1px solid ${line}`,
              fontFamily: "JetBrains Mono",
              fontSize: 14,
              color: muted,
              letterSpacing: 1,
            }}
          >
            <span>LOSS SURFACE</span>
            <span style={{ color: accent }}>ADAM</span>
          </div>
          <svg
            width={plotWidth}
            height={plotHeight}
            viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
          >
            {getContours().map((level, i) => (
              <path
                key={i}
                d={level.d}
                fill="none"
                stroke={contour}
                strokeWidth={level.index ? 1 : 0.6}
                strokeOpacity={(level.index ? 0.42 : 0.24) - level.depth * 0.12}
              />
            ))}
            <path
              d={run.d}
              fill="none"
              stroke={accent}
              strokeWidth={2.2}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <circle cx={run.start[0]} cy={run.start[1]} r={3.5} fill={panel} stroke={accent} strokeWidth={1.6} />
            <circle cx={run.end[0]} cy={run.end[1]} r={10} fill={accent} fillOpacity={0.15} />
            <circle cx={run.end[0]} cy={run.end[1]} r={4.5} fill={accent} />
          </svg>
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: "Newsreader", data: serif, style: "normal", weight: 400 },
        { name: "Instrument Sans", data: sans, style: "normal", weight: 400 },
        { name: "JetBrains Mono", data: mono, style: "normal", weight: 400 },
      ],
    },
  );
}
