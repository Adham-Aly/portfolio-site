import type { ReactNode } from "react";
import graph from "../../backpropagation/_figures/figures.module.css";
import { Graph, placer } from "../../backpropagation/_figures/graph";
import styles from "./figures.module.css";
import type { Matrix } from "./model";

/**
 * What a mark is to the current selection: the thing being computed, one of
 * the (up to two) things it is computed from, or something that plays no
 * part. See figures.module.css.
 */
export type Tone = "self" | "a" | "b" | "off";

/**
 * A position on a drawing, rounded: the server and the browser can disagree
 * about the last digits of a square root, and their markup has to match.
 */
export const round = (value: number) => Math.round(value * 100) / 100;

/** The largest size of any entry of some matrices (ignoring infinities). */
export function largest(...matrices: Matrix[]) {
  return Math.max(...matrices.flat(2).filter(Number.isFinite).map(Math.abs));
}

/**
 * One entry of a matrix: a square whose area is the size of the entry, solid
 * if it is positive and hollow if it is negative. A zero is a speck, and an
 * entry of minus infinity is struck out.
 */
export function Mark({
  x,
  y,
  value,
  max,
  size,
  tone,
}: {
  // Its centre.
  x: number;
  y: number;
  value: number;
  // The entry that would fill the whole `size`.
  max: number;
  size: number;
  tone?: Tone;
}) {
  if (!Number.isFinite(value)) {
    const reach = size * 0.3;
    return (
      <line
        className={styles.struck}
        x1={round(x - reach)}
        y1={round(y + reach)}
        x2={round(x + reach)}
        y2={round(y - reach)}
      />
    );
  }
  const share = Math.min(1, Math.abs(value) / max);
  if (share < 0.012) return <circle className={styles.speck} cx={x} cy={y} r={1.1} />;
  const side = Math.max(3, size * Math.sqrt(share));
  return (
    <rect
      className={styles.mark}
      data-hollow={value < 0 ? "" : undefined}
      data-tone={tone}
      x={round(x - side / 2)}
      y={round(y - side / 2)}
      width={round(side)}
      height={round(side)}
    />
  );
}

/** A matrix: its brackets, and a mark for each of its entries. */
export function Cells({
  x,
  y,
  values,
  max = largest(values),
  pitch = 22,
  rise = pitch,
  size = Math.min(pitch, rise) * 0.68,
  tone,
  brackets = true,
  splitRows = [],
  splitColumns = [],
}: {
  // The top left corner of its first entry's cell.
  x: number;
  y: number;
  values: Matrix;
  max?: number;
  // The width of a cell, and its height.
  pitch?: number;
  rise?: number;
  size?: number;
  tone?: (row: number, column: number) => Tone | undefined;
  brackets?: boolean;
  // The rows and columns that a bar is drawn in front of.
  splitRows?: readonly number[];
  splitColumns?: readonly number[];
}) {
  const width = values[0].length * pitch;
  const height = values.length * rise;
  return (
    <g>
      {brackets ? (
        <>
          <path className={styles.bracket} d={`M${x} ${y - 1}h-4v${height + 2}h4`} />
          <path className={styles.bracket} d={`M${x + width} ${y - 1}h4v${height + 2}h-4`} />
        </>
      ) : null}
      {splitRows.map((row) => (
        <line
          key={`r${row}`}
          className={styles.split}
          x1={x}
          y1={y + row * rise}
          x2={x + width}
          y2={y + row * rise}
        />
      ))}
      {splitColumns.map((column) => (
        <line
          key={`c${column}`}
          className={styles.split}
          x1={x + column * pitch}
          y1={y}
          x2={x + column * pitch}
          y2={y + height}
        />
      ))}
      {values.map((entries, row) =>
        entries.map((value, column) => (
          <Mark
            key={`${row} ${column}`}
            x={x + (column + 0.5) * pitch}
            y={y + (row + 0.5) * rise}
            value={value}
            max={max}
            size={size}
            tone={tone?.(row, column)}
          />
        )),
      )}
    </g>
  );
}

/** One part of a strip: a matrix, or the sign between two of them. */
export type Piece =
  | {
      values: Matrix;
      max?: number;
      name?: ReactNode;
      tone?: (row: number, column: number) => Tone | undefined;
      splitRows?: readonly number[];
      splitColumns?: readonly number[];
    }
  | { sign: string };

const EDGE = 6;
const SIGN = 30;

function arrange(pieces: readonly Piece[], pitch: number) {
  const placed: { piece: Piece; left: number; width: number }[] = [];
  let left = EDGE;
  for (const piece of pieces) {
    const width = "sign" in piece ? SIGN : piece.values[0].length * pitch + 2 * EDGE;
    placed.push({ piece, left, width });
    left += width;
  }
  return { placed, width: left + EDGE };
}

/**
 * Matrices side by side with the signs of a sum or a product between them,
 * each with its name underneath.
 */
export function Strip({ pieces, pitch = 22 }: { pieces: readonly Piece[]; pitch?: number }) {
  const rows = Math.max(...pieces.map((piece) => ("sign" in piece ? 0 : piece.values.length)));
  const named = pieces.some((piece) => !("sign" in piece) && piece.name);
  const top = 4;
  const height = top + rows * pitch + (named ? 28 : 4);
  const { placed, width } = arrange(pieces, pitch);
  const at = placer(width, height);

  return (
    <Graph
      width={width}
      height={height}
      lines={placed.map(({ piece, left }, index) =>
        "sign" in piece ? null : (
          <Cells
            key={index}
            x={left + EDGE}
            y={top + ((rows - piece.values.length) * pitch) / 2}
            values={piece.values}
            max={piece.max}
            pitch={pitch}
            tone={piece.tone}
            splitRows={piece.splitRows}
            splitColumns={piece.splitColumns}
          />
        ),
      )}
    >
      {placed.map(({ piece, left, width: span }, index) =>
        "sign" in piece ? (
          <span key={index} className={styles.word} style={at(left + span / 2, top + (rows * pitch) / 2)}>
            {piece.sign}
          </span>
        ) : piece.name ? (
          <span
            key={index}
            className={graph.label}
            style={at(left + span / 2, top + rows * pitch + 17)}
          >
            {piece.name}
          </span>
        ) : null,
      )}
    </Graph>
  );
}

/** A straight line that ends in an open arrowhead. */
export function arrow(x1: number, y1: number, x2: number, y2: number, head = 5) {
  const angle = Math.atan2(y2 - y1, x2 - x1);
  const wing = (turn: number) =>
    `${round(x2 - head * Math.cos(angle + turn))} ${round(y2 - head * Math.sin(angle + turn))}`;
  return `M${round(x1)} ${round(y1)}L${round(x2)} ${round(y2)}M${wing(0.62)}L${round(x2)} ${round(y2)}L${wing(-0.62)}`;
}

/** An open arrowhead on its own, with its tip at a point and pointing along `angle`. */
export function chevron(x: number, y: number, angle: number, head = 5) {
  const wing = (turn: number) =>
    `${round(x - head * Math.cos(angle + turn))} ${round(y - head * Math.sin(angle + turn))}`;
  return `M${wing(0.62)}L${x} ${y}L${wing(-0.62)}`;
}

export const RIGHT = 0;
export const DOWN = Math.PI / 2;
export const UP = -Math.PI / 2;

/** A row of choices under a drawing, on the site's dotted rule. */
export function Picks({
  label,
  items,
  chosen,
  onChoose,
  className = "mt-5",
}: {
  // What the choices are, for assistive technology.
  label: string;
  items: readonly ReactNode[];
  chosen: number;
  onChoose: (index: number) => void;
  className?: string;
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className={`flex flex-wrap items-baseline justify-center gap-x-7 gap-y-3 ${className}`}
    >
      {items.map((item, index) => (
        <button
          key={index}
          type="button"
          className={graph.pick}
          aria-pressed={index === chosen}
          onClick={() => onChoose(index)}
        >
          {item}
        </button>
      ))}
    </div>
  );
}

/** What to do with a figure, in a line under it. */
export function Hint({ children }: { children: ReactNode }) {
  return <p className="mt-5 text-center text-[0.875rem] text-muted italic">{children}</p>;
}
