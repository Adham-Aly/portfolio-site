import type { ReactNode } from "react";
import { piecePaths } from "@/app/blog/human-like-chess/_figures/pieces";

/*
 * Small marks set in front of names on the home page, in the colour of the
 * text. Projects with a logo of their own get it, in one colour; the others
 * get a plain drawing of what they are.
 */

function Mark({ viewBox, children }: { viewBox: string; children: ReactNode }) {
  return (
    <svg
      aria-hidden="true"
      viewBox={viewBox}
      fill="currentColor"
      className="absolute top-[0.1em] left-0 size-[1.15em]"
    >
      {children}
    </svg>
  );
}

/** A processor: the engine runs on the GPU. */
export function EngineMark() {
  return (
    <Mark viewBox="0 0 24 24">
      <path
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        d="M9 5V2M15 5V2M9 22v-3M15 22v-3M5 9H2M5 15H2M22 9h-3M22 15h-3"
      />
      <rect
        x="5"
        y="5"
        width="14"
        height="14"
        rx="2.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
      />
      <rect x="9.25" y="9.25" width="5.5" height="5.5" rx="0.75" />
    </Mark>
  );
}

/** Lines of text, with the next word still to come. */
export function LanguageModelMark() {
  return (
    <Mark viewBox="0 0 24 24">
      <path
        fill="none"
        stroke="currentColor"
        strokeWidth="2.25"
        strokeLinecap="round"
        d="M3 5.5h18M3 12h18M3 18.5h6"
      />
      <rect x="13" y="15.25" width="6.5" height="6.5" rx="0.75" />
    </Mark>
  );
}

/** A knight, from the set on the chess post's boards. */
export function ChessMark() {
  return (
    <Mark viewBox="0.11 0.13 0.78 0.78">
      <path d={piecePaths.bN} />
    </Mark>
  );
}

/** Quartermaster's logo. */
export function QuartermasterMark() {
  return (
    <Mark viewBox="-20 -20 400 396">
      <path d="M239.63 0c0 64.01-24.93 124.18-70.19 169.44S64.01 239.63 0 239.63v-120c65.96 0 119.63-53.67 119.63-119.63h120Z" />
      <path d="M239.63 116.07h120v120h-120zM118.98 236.07h120v120h-120z" />
    </Mark>
  );
}

/** WMOJ's logo, without the loose dots, which are too small to show here. */
export function WmojMark() {
  return (
    <Mark viewBox="62 61 585 585">
      <g fill="none" stroke="currentColor">
        <path strokeWidth="37" d="m355 81 238 138v268L355 625 117 487V219Z" />
        <path
          strokeWidth="26"
          d="m252 231 103-52 110 52M183 265l172 97 173-97M263 303l92-60 92 60M355 362v250M183 334l120 70v40l52 30 53-30v-40l57-32M183 440l172 97 110-60M183 440l60-27M528 334v180"
        />
      </g>
      <path d="M329 179a26 26 0 1 0 52 0 26 26 0 1 0-52 0M226 231a26 26 0 1 0 52 0 26 26 0 1 0-52 0M437 231a26 26 0 1 0 52 0 26 26 0 1 0-52 0M157 265a26 26 0 1 0 52 0 26 26 0 1 0-52 0M502 265a26 26 0 1 0 52 0 26 26 0 1 0-52 0M157 334a26 26 0 1 0 52 0 26 26 0 1 0-52 0M502 334a26 26 0 1 0 52 0 26 26 0 1 0-52 0M439 372a26 26 0 1 0 52 0 26 26 0 1 0-52 0M157 440a26 26 0 1 0 52 0 26 26 0 1 0-52 0M227 479a26 26 0 1 0 52 0 26 26 0 1 0-52 0M439 477a26 26 0 1 0 52 0 26 26 0 1 0-52 0" />
    </Mark>
  );
}

/** Dr. Rocket's logo. */
export function DrRocketMark() {
  return (
    <Mark viewBox="-25.63 0 145.79 145.79">
      <path d="m92.15 67.94-6.89-7.15c-2.12-2.19-3.3-5.12-3.3-8.18V33.62c0-1.7-.68-3.34-1.89-4.54L53.72 2.68c-3.56-3.57-9.35-3.57-12.91 0L14.46 29.08c-1.21 1.2-1.88 2.84-1.88 4.54v18.99c0 3.05-1.19 5.99-3.31 8.19l-6.89 7.14c-1.53 1.58-2.38 3.7-2.38 5.9v34.41c0 7.43 8.78 11.37 14.33 6.43l23.35-20.81c5.47-4.87 13.71-4.87 19.17 0l23.35 20.8c5.54 4.94 14.33 1.01 14.33-6.42V73.84c0-2.2-.86-4.32-2.38-5.9ZM67.98 47.09l-7.55 2.22c-4.3 1.26-7.66 4.62-8.92 8.91l-2.22 7.56c-.59 2.03-3.47 2.03-4.06 0l-2.22-7.56c-1.26-4.29-4.62-7.65-8.92-8.91l-7.55-2.22c-2.03-.6-2.03-3.47 0-4.07l7.55-2.21c4.3-1.27 7.66-4.62 8.92-8.92l2.22-7.56c.59-2.03 3.47-2.03 4.06 0l2.22 7.56c1.26 4.3 4.62 7.65 8.92 8.92l7.55 2.21c2.03.6 2.03 3.47 0 4.07Z" />
      <path d="m64.31 123.89-12.77 19.58c-2.01 3.09-6.54 3.09-8.55 0l-12.77-19.58c-2.02-3.09-1.55-7.18 1.11-9.74l11.48-11.02c2.49-2.39 6.42-2.39 8.91 0l11.48 11.02c2.66 2.56 3.13 6.64 1.11 9.74Z" />
    </Mark>
  );
}

/** The Computer Science Club's logo, </>, as plain strokes. */
export function ClubMark() {
  return (
    <Mark viewBox="-1.5 -1.5 27 27">
      <path
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="m6 7-5 5 5 5M18 7l5 5-5 5M14.25 4.5l-4.5 15"
      />
    </Mark>
  );
}
