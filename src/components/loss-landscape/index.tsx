import { getContours } from "@/lib/contours";
import { OptimizerPlot } from "./optimizer-plot";

/**
 * Home page plate: Adam descending a small non-convex loss surface. The
 * contours are computed on the server at build time, so the browser only
 * receives static SVG plus the few kilobytes that run the optimiser.
 */
export function LossLandscape() {
  return (
    <OptimizerPlot>
      <g fill="none" stroke="var(--ink)" strokeLinejoin="round">
        {getContours().map((level, i) => (
          <path
            key={i}
            d={level.d}
            vectorEffect="non-scaling-stroke"
            // Every fifth line is an index contour, as on a survey map.
            strokeWidth={level.index ? 0.9 : 0.55}
            strokeOpacity={level.index ? 0.5 : 0.26}
          />
        ))}
      </g>
    </OptimizerPlot>
  );
}
