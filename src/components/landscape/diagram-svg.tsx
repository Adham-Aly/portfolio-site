import type { BlockDiagram } from "@/lib/block-diagram";
import { INK, OPTIMIZER_COLORS, PAPER } from "@/lib/landscape-palette";

/**
 * A block diagram (src/lib/block-diagram.ts) as plain SVG. Plain enough for
 * satori, so the Open Graph card draws it too.
 */
export function DiagramSvg({
  diagram,
  className,
  title,
}: {
  diagram: BlockDiagram;
  className?: string;
  title?: string;
}) {
  return (
    <svg
      width={diagram.width}
      height={diagram.height}
      viewBox={`-4 -4 ${diagram.width + 8} ${diagram.height + 8}`}
      className={className}
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      {diagram.slices.map(({ fill, lines }, i) => (
        <g key={i}>
          <path d={fill} fill={PAPER} />
          {lines.map(({ d, color }, j) => (
            <path
              key={j}
              d={d}
              fill="none"
              stroke={color}
              strokeWidth={1}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          ))}
        </g>
      ))}
      {diagram.strata.fills.map(({ d, color }, i) => (
        <path key={i} d={d} fill={color} />
      ))}
      {diagram.strata.lines.map((d, i) => (
        <path key={i} d={d} fill="none" stroke={INK} strokeWidth={1} strokeOpacity={0.4} />
      ))}
      {diagram.walls.map((d, i) => (
        <path
          key={i}
          d={d}
          fill="none"
          stroke={INK}
          strokeWidth={1.4}
          strokeOpacity={0.85}
          strokeLinejoin="round"
        />
      ))}
      {(["sgd", "adam"] as const).map((optimizer) => (
        <g key={optimizer}>
          {/* A paper casing, as in the live figure, keeps each path clear. */}
          <path
            d={diagram.paths[optimizer]}
            fill="none"
            stroke={PAPER}
            strokeWidth={6.4}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d={diagram.paths[optimizer]}
            fill="none"
            stroke={OPTIMIZER_COLORS[optimizer]}
            strokeWidth={3.4}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
      ))}
      {(["sgd", "adam"] as const).map((optimizer) => (
        <circle
          key={optimizer}
          cx={diagram.ends[optimizer][0]}
          cy={diagram.ends[optimizer][1]}
          r={6.5}
          fill={OPTIMIZER_COLORS[optimizer]}
          stroke={INK}
          strokeWidth={1.5}
        />
      ))}
      <circle
        cx={diagram.starts[0]}
        cy={diagram.starts[1]}
        r={6}
        fill={PAPER}
        stroke={INK}
        strokeWidth={2}
      />
    </svg>
  );
}
