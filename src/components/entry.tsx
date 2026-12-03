import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowRightIcon, ArrowUpRightIcon } from "@/components/icons";

/**
 * A home page section: a sticky label column beside its entries on wide
 * screens, stacked above them on narrow ones.
 */
export function Section({
  id,
  index,
  title,
  aside,
  children,
}: {
  id: string;
  index: string;
  title: string;
  aside?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      className="border-t border-line py-12 sm:py-16 lg:grid lg:grid-cols-[12rem_minmax(0,1fr)] lg:gap-12"
    >
      <div className="mb-8 self-start lg:sticky lg:top-24 lg:mb-0">
        <p className="font-mono text-xs text-accent">{index}</p>
        <h2
          id={`${id}-title`}
          className="mt-1.5 font-serif text-[1.75rem] leading-tight font-normal tracking-[-0.01em]"
        >
          {title}
        </h2>
        {aside ? <div className="mt-3">{aside}</div> : null}
      </div>
      <div className="min-w-0">{children}</div>
    </section>
  );
}

/** One role, project or work in progress. */
export function Entry({
  title,
  href,
  aside,
  meta,
  highlights,
}: {
  title: string;
  // Live link for the title (opens in a new tab).
  href?: string;
  // Right-hand column: the stack, or the period of a role.
  aside: ReactNode;
  meta?: ReactNode;
  highlights: string[];
}) {
  return (
    <article className="border-b border-line py-9 first:pt-0 last:border-b-0 last:pb-0">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2.5">
        <h3 className="text-lg leading-snug font-semibold tracking-[-0.01em]">
          {href ? (
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="group inline-flex items-baseline gap-1.5 rounded-sm transition-colors hover:text-accent"
            >
              {title}
              <ArrowUpRightIcon
                size={15}
                className="relative top-0.5 shrink-0 self-center text-muted transition-[transform,color] group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-accent"
              />
            </a>
          ) : (
            title
          )}
        </h3>
        {aside}
      </div>
      {meta ? <p className="mt-1 text-[0.9375rem] text-muted">{meta}</p> : null}
      <ul className="mt-4 space-y-2.5 text-[0.96875rem] leading-relaxed text-body">
        {highlights.map((highlight, index) => (
          <li key={index} className="relative pl-5 text-pretty">
            <span
              aria-hidden="true"
              className="absolute top-[0.8em] left-0 h-px w-2.5 bg-line-strong"
            />
            {highlight}
          </li>
        ))}
      </ul>
    </article>
  );
}

export function Stack({ items }: { items: string[] }) {
  return (
    <ul aria-label="Stack" className="flex flex-wrap gap-1.5">
      {items.map((item) => (
        <li
          key={item}
          className="rounded-md border border-line bg-surface/60 px-2 py-0.5 font-mono text-[0.6875rem] leading-5 text-muted"
        >
          {item}
        </li>
      ))}
    </ul>
  );
}

/** A small arrow link inside an entry's meta line ("Read more", "Source"). */
export function MetaLink({
  href,
  external = false,
  children,
}: {
  href: string;
  external?: boolean;
  children: ReactNode;
}) {
  const className =
    "group inline-flex items-center gap-1 font-medium text-foreground transition-colors hover:text-accent";
  const Icon = external ? ArrowUpRightIcon : ArrowRightIcon;
  const icon = (
    <Icon
      size={13}
      className="text-muted transition-[transform,color] group-hover:translate-x-0.5 group-hover:text-accent"
    />
  );
  return external ? (
    <a href={href} target="_blank" rel="noopener noreferrer" className={className}>
      {children}
      {icon}
    </a>
  ) : (
    <Link href={href} className={className}>
      {children}
      {icon}
    </Link>
  );
}
