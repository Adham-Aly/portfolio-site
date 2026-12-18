import type { ReactNode } from "react";
import {
  ChessMark,
  ClubMark,
  DrRocketMark,
  EngineMark,
  LanguageModelMark,
  QuartermasterMark,
  WmojMark,
} from "@/components/marks";

/**
 * The resume in a few lines, for the home page: a sentence for each project
 * and one for the experience, in the resume's order. The facts and wording
 * are the resume's (src/lib/resume.ts); when those change, so should these.
 */
export function Highlights() {
  return (
    <ul className="mt-4 space-y-2.5">
      <Item>
        Built an <Name mark={<EngineMark />}>LLM inference engine</Name> from scratch in C++ that
        runs local models on a Mac’s GPU, with no ML framework underneath.
      </Item>
      <Item>
        Wrote a <Name mark={<LanguageModelMark />}>GPT-style language model</Name> from scratch in
        C++, coding every part by hand, including backpropagation and the training loop.
      </Item>
      <Item>
        Built and trained a <Name mark={<ChessMark />}>human-like chess transformer</Name> in
        PyTorch on 10,000 public Lichess games, so it learns how people at a given rating play,
        mistakes included.
      </Item>
      <Item>
        Architected{" "}
        <Name mark={<QuartermasterMark />} href="https://github.com/flotilla-labs/quartermaster">
          Quartermaster
        </Name>
        , an open-source orchestrator that splits coding work across parallel agents and lands it
        as pull requests.
      </Item>
      <Item>
        Co-founded{" "}
        <Name mark={<WmojMark />} href="https://wmoj.ca">
          WMOJ
        </Name>
        , an open-source competitive programming judge used by 3+ Halton District School Board
        schools.
      </Item>
      <Item>
        Built{" "}
        <Name mark={<DrRocketMark />} href="https://github.com/MoizDev/Dr.-Rocket">
          Dr. Rocket
        </Name>
        , an open-source Racket IDE with a debugger and code visualizer, adopted by University of
        Waterloo first-years.
      </Item>
      <Item>
        Led competitive programming at the White Oaks{" "}
        <Name mark={<ClubMark />} href="https://wmoj.ca/csclub">
          Computer Science Club
        </Name>
        , teaching 50+ students DFS, BFS, and Dijkstra’s for the CCC, and directed the{" "}
        <Name href="https://www.triolympiad.ca/">WOSS TriOlympiad</Name>.
      </Item>
    </ul>
  );
}

function Item({ children }: { children: ReactNode }) {
  return (
    <li className="relative pl-5 text-pretty">
      <svg
        aria-hidden="true"
        viewBox="0 0 8 12"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="absolute top-[0.48em] left-0.5 h-[0.6em] w-[0.4em] text-muted/60"
      >
        <path d="m2 1.5 4.5 4.5L2 10.5" />
      </svg>
      {children}
    </li>
  );
}

/**
 * A project's or a group's name, with its mark in front. The mark sits in
 * padding at the start of the name, so it can never be left behind at the end
 * of a line.
 */
function Name({ mark, href, children }: { mark?: ReactNode; href?: string; children: string }) {
  const name = href ? (
    <a href={href} target="_blank" rel="noopener noreferrer" className="title-link">
      {children}
    </a>
  ) : (
    children
  );
  if (!mark) return name;
  return (
    <span className="relative pl-[1.4em]">
      {mark}
      {name}
    </span>
  );
}
