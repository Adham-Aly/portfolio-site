import type { ReactNode } from "react";

/** A home page section: a small-caps heading over its entries. */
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
    <section aria-labelledby={`${id}-title`} className="mt-16 sm:mt-24">
      <h2
        id={`${id}-title`}
        className="smallcaps border-b border-line pb-2 text-[1.0625rem] font-semibold"
      >
        {title}
      </h2>
      <div className="mt-7 space-y-10 sm:mt-9 sm:space-y-12">{children}</div>
    </section>
  );
}

/**
 * One role, project or work in progress. The title, its descriptor and the
 * highlights run in the reading column; dates, stack and links sit in the
 * margin beside the title on wide screens, and under it on narrow ones.
 */
export function Entry({
  title,
  href,
  subtitle,
  notes,
  highlights,
}: {
  title: string;
  // Live link for the title (opens in a new tab).
  href?: string;
  subtitle?: ReactNode;
  // Margin notes, one per line on wide screens, run together on narrow ones.
  notes: ReactNode[];
  highlights: string[];
}) {
  return (
    <article className="columns">
      <div>
        <h3 className="font-semibold">
          {href ? (
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="underline decoration-line-strong decoration-1 underline-offset-[0.2em] transition-colors hover:text-link hover:decoration-current"
            >
              {title}
            </a>
          ) : (
            title
          )}
        </h3>
        {subtitle ? <p className="text-muted italic">{subtitle}</p> : null}
      </div>

      <ul className="margin mt-1 flex flex-wrap text-[0.9375rem] leading-snug text-muted lg:row-span-2 lg:mt-0 lg:block lg:space-y-1 lg:pt-[0.2rem]">
        {notes.map((note, index) => (
          <li
            key={index}
            className="not-first:before:mx-[0.3em] not-first:before:content-['·'] lg:not-first:before:content-none"
          >
            {note}
          </li>
        ))}
      </ul>

      <ul className="mt-3 list-disc space-y-2 pl-[1.15em] text-body marker:text-line-strong">
        {highlights.map((highlight, index) => (
          <li key={index} className="pl-[0.2em] text-pretty">
            {highlight}
          </li>
        ))}
      </ul>
    </article>
  );
}
