import type { ReactNode } from "react";

/** A section of the resume: a small-caps heading, ruled off, over its contents. */
export function Section({
  id,
  title,
  children,
}: {
  id: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <section aria-labelledby={`${id}-title`} className="mt-4">
      <h2
        id={`${id}-title`}
        className="smallcaps border-b border-line-strong text-[1.0625rem] leading-snug font-semibold"
      >
        {title}
      </h2>
      <div className="mt-1.5 space-y-2.5">{children}</div>
    </section>
  );
}

/**
 * One role, project or degree, headed like the PDF's. With one note (a
 * stack), the subtitle follows the title and the note stands at the far right
 * of the same line. With two (a place, dates), the subtitle has a second line
 * and a note stands at the end of each. What doesn't fit moves down a line; on
 * phones, the subtitle always does.
 */
export function Entry({
  title,
  href,
  subtitle,
  notes: [note, secondNote],
  highlights = [],
}: {
  title: string;
  // Live link for the title (opens in a new tab).
  href?: string;
  subtitle: string;
  notes: [string, string?];
  highlights?: string[];
}) {
  const heading = (
    <h3 className="inline font-semibold">
      {href ? (
        <a href={href} target="_blank" rel="noopener noreferrer" className="title-link">
          {title}
        </a>
      ) : (
        title
      )}
    </h3>
  );
  const descriptor = (
    <span className="text-[0.8125rem] text-muted italic max-sm:block">{subtitle}</span>
  );

  return (
    <article>
      {secondNote ? (
        <>
          <Line left={heading} right={note} />
          <Line left={descriptor} right={secondNote} />
        </>
      ) : (
        <Line
          left={
            <>
              {heading} {descriptor}
            </>
          }
          right={note}
        />
      )}

      {highlights.length > 0 ? (
        <ul className="mt-0.5 list-disc space-y-px pl-[1.1em] text-body marker:text-muted/60">
          {highlights.map((highlight, index) => (
            <li key={index} className="pl-[0.1em] text-pretty">
              {highlight}
            </li>
          ))}
        </ul>
      ) : null}
    </article>
  );
}

/** Two things at either end of a line, or one under the other if it's too short. */
function Line({ left, right }: { left: ReactNode; right: string }) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-x-3">
      <div>{left}</div>
      <p className="text-[0.8125rem] text-muted">{right}</p>
    </div>
  );
}
