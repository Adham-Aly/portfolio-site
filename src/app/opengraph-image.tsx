import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { DiagramSvg } from "@/components/landscape/diagram-svg";
import { blockDiagram } from "@/lib/block-diagram";
import { INK, OPTIMIZER_COLORS, PAPER } from "@/lib/landscape-palette";
import { ogImageAlt, ogImageSize } from "@/lib/seo";
import { siteConfig } from "@/lib/site";
import { createTerrain } from "@/lib/terrain";

// Shared with the metadata in src/lib/seo.ts so the card's real dimensions and
// the og:image tags describing it cannot disagree.
export const alt = ogImageAlt;
export const size = ogImageSize;
export const contentType = "image/png";

// The palette, duplicated from globals.css because satori resolves styles at
// build time and never sees the stylesheet's custom properties.
const paper = PAPER;
const ink = INK;
const ink2 = "#44433f";
const ink3 = "#6b6a64";
const { adam, sgd } = OPTIMIZER_COLORS;

// The home page draws a new surface every visit; the card always shows this
// one, picked because both optimisers take visibly different routes on it.
const CARD_SEED = 20261321;

export default async function Image() {
  // process.cwd() is the project root. Read at build time, since this route is
  // prerendered to a static PNG. Satori needs static (non-variable) fonts.
  const fonts = join(process.cwd(), "assets/fonts");
  const [display, text, italic] = await Promise.all([
    readFile(join(fonts, "SourceSerif4-Display.woff")),
    readFile(join(fonts, "SourceSerif4-Text.woff")),
    readFile(join(fonts, "SourceSerif4-Italic.woff")),
  ]);

  const diagram = blockDiagram(createTerrain(CARD_SEED), { scale: 205 });

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "stretch",
          padding: "72px 56px 64px 72px",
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
            width: 460,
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
          <div style={{ display: "flex", alignItems: "center", fontSize: 22, color: ink3 }}>
            <div style={{ fontFamily: "Source Serif Italic", fontSize: 24 }}>
              {siteConfig.url.replace(/^https?:\/\//, "")}
            </div>
            <div style={{ display: "flex", alignItems: "center", marginLeft: 36 }}>
              <div style={{ width: 26, height: 3, background: adam, marginRight: 9 }} />
              Adam
              <div style={{ width: 26, height: 3, background: sgd, margin: "0 9px 0 22px" }} />
              SGD
            </div>
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center" }}>
          <DiagramSvg diagram={diagram} />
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
