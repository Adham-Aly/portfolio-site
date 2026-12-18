import type { CSSProperties, ReactNode } from "react";
import styles from "./figures.module.css";

/**
 * What an element is to the current selection; see figures.module.css.
 * "done" marks a node whose adjoint is already known.
 */
export type Tone = "self" | "a" | "b" | "done";

/**
 * A drawing in its own units: `lines` go into an SVG with that viewBox, and
 * `children` (nodes and labels) are laid over it at the same coordinates.
 */
export function Graph({
  width,
  height,
  lines,
  children,
}: {
  width: number;
  height: number;
  lines: ReactNode;
  children?: ReactNode;
}) {
  const style = {
    "--u": `calc(100cqw / ${width})`,
    aspectRatio: `${width} / ${height}`,
    maxWidth: `${width}px`,
  } as CSSProperties;
  return (
    <div className={styles.graph} style={style}>
      <svg className={styles.lines} viewBox={`0 0 ${width} ${height}`} aria-hidden="true">
        {lines}
      </svg>
      {children}
    </div>
  );
}

/** Turns drawing coordinates into a position over a Graph of that size. */
export function placer(width: number, height: number) {
  return (x: number, y: number): CSSProperties => ({
    left: `${(x / width) * 100}%`,
    top: `${(y / height) * 100}%`,
  });
}

/** A variable in a graph. With `onSelect` it is a button, otherwise a mark. */
export function GraphNode({
  style,
  tone,
  onSelect,
  pressed,
  name,
  children,
}: {
  style: CSSProperties;
  tone?: Tone;
  onSelect?: () => void;
  pressed?: boolean;
  // Spoken name of the button, since its content is a single letter.
  name?: string;
  children: ReactNode;
}) {
  if (!onSelect) {
    return (
      <span className={styles.node} style={style} data-tone={tone}>
        {children}
      </span>
    );
  }
  return (
    <button
      type="button"
      className={styles.node}
      style={style}
      data-tone={tone}
      aria-pressed={pressed}
      aria-label={name}
      onClick={onSelect}
    >
      {children}
    </button>
  );
}

/** One of several alternatives sharing a cell; only `current` is shown. */
export function Swap<Key extends string>({
  current,
  items,
  className = "",
}: {
  current: Key;
  items: Partial<Record<Key, ReactNode>>;
  className?: string;
}) {
  return (
    <div className={`${styles.swap} ${className}`} aria-live="polite">
      {(Object.keys(items) as Key[]).map((key) => (
        <div key={key} aria-hidden={key !== current}>
          {items[key]}
        </div>
      ))}
    </div>
  );
}
