"use client";

import { Fragment, useSyncExternalStore, type ReactNode } from "react";

/** Where the computer layout starts: `64rem` in globals.css. */
const COMPUTER = "(min-width: 64rem)";

function subscribe(onChange: () => void) {
  const query = window.matchMedia(COMPUTER);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

/**
 * The home page's two parts. On phones and upright tablets the figure comes
 * first; on computers it follows the text, beside or below it.
 *
 * The stylesheet alone puts them where they go (see `.home`), so nothing
 * moves as the page loads. Here they also change places in the document, so
 * that the keyboard and screen readers meet them in the order they're seen.
 */
export function HomeLayout({ text, figure }: { text: ReactNode; figure: ReactNode }) {
  const textFirst = useSyncExternalStore(
    subscribe,
    () => window.matchMedia(COMPUTER).matches,
    () => true,
  );
  // Keyed, so that changing places moves them rather than making them anew.
  const parts = [
    <div key="text" className="page">
      {text}
    </div>,
    <Fragment key="figure">{figure}</Fragment>,
  ];
  return <div className="home">{textFirst ? parts : parts.reverse()}</div>;
}
