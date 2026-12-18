import type { ReactNode } from "react";
import type { Block, BlockDiagram } from "@/lib/block-diagram";
import { INK, OPTIMIZER_COLORS, PAPER } from "@/lib/landscape-palette";

/**
 * A block (src/lib/block-diagram.ts) as plain SVG, with whatever is on it as
 * children. Plain enough for satori, so the Open Graph card draws it too.
 */
export function BlockSvg({
  block,
  className,
  title,
  children,
}: {
  block: Block;
  className?: string;
  title?: string;
  children: ReactNode;
}) {
  return (
    <svg
      width={block.width}
      height={block.height}
      viewBox={`-4 -4 ${block.width + 8} ${block.height + 8}`}
      className={className}
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      {block.slices.map(({ fill, lines }, i) => (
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
      {block.strata.fills.map(({ d, color }, i) => (
        <path key={i} d={d} fill={color} />
      ))}
      {block.strata.lines.map((d, i) => (
        <path key={i} d={d} fill="none" stroke={INK} strokeWidth={1} strokeOpacity={0.4} />
      ))}
      {block.walls.map((d, i) => (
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
      {children}
    </svg>
  );
}

/** A block with the paths Adam and SGD take down it. */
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
    <BlockSvg block={diagram} className={className} title={title}>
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
    </BlockSvg>
  );
}
