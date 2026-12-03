import { getContours } from "@/lib/contours";
import { OptimizerPlot } from "./optimizer-plot";

/**
 * Home page hero figure: Adam descending a small non-convex loss surface.
 * The contours are computed on the server at build time, so the browser only
 * receives static SVG plus the few kilobytes that run the optimiser.
 */
export function LossLandscape() {
  return (
    <OptimizerPlot>
      <g fill="none" stroke="var(--contour)" strokeLinejoin="round">
        {getContours().map((level, i) => (
          <path
            key={i}
            d={level.d}
            strokeWidth={level.index ? 1 : 0.6}
            // Lines darken towards the bottom of the basins.
            strokeOpacity={(level.index ? 0.42 : 0.24) - level.depth * 0.12}
          />
        ))}
      </g>
    </OptimizerPlot>
  );
}
