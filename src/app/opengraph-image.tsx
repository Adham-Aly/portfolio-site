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

// The light palette, duplicated from globals.css because satori resolves
// styles at build time and never sees the stylesheet's custom properties.
const paper = "#fdfdfb";
const ink = "#1c1c1a";
const ink2 = "#44433f";
const ink3 = "#6b6a64";
const ruleStrong = "#cbc9c1";
const path = "#1f77b4";

export default async function Image() {
  // process.cwd() is the project root. Read at build time, since this route is
  // prerendered to a static PNG. Satori needs static (non-variable) fonts.
  const fonts = join(process.cwd(), "assets/fonts");
  const [display, text, italic] = await Promise.all([
    readFile(join(fonts, "SourceSerif4-Display.woff")),
    readFile(join(fonts, "SourceSerif4-Text.woff")),
    readFile(join(fonts, "SourceSerif4-Italic.woff")),
  ]);

  const run = descend(...DEFAULT_START);
  const plotWidth = 540;
  const plotHeight = (plotWidth * VIEW.height) / VIEW.width;
  // The plot is drawn at its view size and scaled, so strokes are set in
  // view units: divide by the scale to get the intended pixel widths.
  const unit = VIEW.width / plotWidth;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          justifyContent: "space-between",
          padding: "72px 64px 64px 72px",
          background: paper,
          color: ink,
          fontFamily: "Source Serif Text",
        }}
      >
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            width: 450,
          }}
        >
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ fontFamily: "Source Serif Display", fontSize: 72, lineHeight: 1 }}>
              {siteConfig.name}
            </div>
            <div style={{ marginTop: 32, fontSize: 26, lineHeight: 1.45, color: ink2 }}>
              {siteConfig.tagline}
            </div>
          </div>
          <div style={{ fontFamily: "Source Serif Italic", fontSize: 24, color: ink3 }}>
            {siteConfig.url.replace(/^https?:\/\//, "")}
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", justifyContent: "center" }}>
          <div style={{ display: "flex", position: "relative", paddingLeft: 28, paddingBottom: 30 }}>
            <div
              style={{
                display: "flex",
                borderLeft: `1px solid ${ruleStrong}`,
                borderBottom: `1px solid ${ruleStrong}`,
              }}
            >
              <svg width={plotWidth} height={plotHeight} viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}>
                {getContours().map((level, i) => (
                  <path
                    key={i}
                    d={level.d}
                    fill="none"
                    stroke={ink}
                    strokeWidth={(level.index ? 1 : 0.6) * unit}
                    strokeOpacity={level.index ? 0.5 : 0.26}
                  />
                ))}
                <path
                  d={run.d}
                  fill="none"
                  stroke={path}
                  strokeWidth={2.2 * unit}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <circle
                  cx={run.start[0]}
                  cy={run.start[1]}
                  r={4 * unit}
                  fill={paper}
                  stroke={path}
                  strokeWidth={1.8 * unit}
                />
                <circle cx={run.end[0]} cy={run.end[1]} r={4.5 * unit} fill={path} />
              </svg>
            </div>
            <div
              style={{
                position: "absolute",
                top: -6,
                left: 0,
                fontFamily: "Source Serif Italic",
                fontSize: 22,
                color: ink3,
              }}
            >
              θ₂
            </div>
            <div
              style={{
                position: "absolute",
                right: 0,
                bottom: -4,
                fontFamily: "Source Serif Italic",
                fontSize: 22,
                color: ink3,
              }}
            >
              θ₁
            </div>
          </div>
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: "Source Serif Display", data: display, style: "normal", weight: 400 },
        { name: "Source Serif Text", data: text, style: "normal", weight: 400 },
        { name: "Source Serif Italic", data: italic, style: "normal", weight: 400 },
      ],
    },
  );
}
