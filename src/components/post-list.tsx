import Link from "next/link";
import { ArrowRightIcon } from "@/components/icons";
import { formatDate, posts } from "@/lib/posts";

/** Every post, newest first: date in the margin, title and excerpt beside it. */
export function PostList({
  headingLevel = "h2",
  flush = false,
}: {
  headingLevel?: "h2" | "h3";
  // Drops the top rule and padding, for lists that sit under a section rule.
  flush?: boolean;
}) {
  const Heading = headingLevel;
  const sorted = [...posts].sort((a, b) => (a.date < b.date ? 1 : -1));

  return (
    <ol className={flush ? "" : "border-t border-line"}>
      {sorted.map((post) => (
        <li
          key={post.slug}
          className={`group/item border-b border-line ${flush ? "last:border-b-0" : ""}`}
        >
          <Link
            href={`/blog/${post.slug}`}
            className={`group grid gap-x-8 gap-y-1.5 py-7 ${
              flush
                ? "grid-cols-[minmax(0,1fr)_auto] group-first/item:pt-0 group-last/item:pb-0"
                : "sm:grid-cols-[9.5rem_minmax(0,1fr)_auto]"
            }`}
          >
            <time
              dateTime={post.date}
              className={`font-mono text-xs leading-6 text-muted tabular-nums ${flush ? "col-span-2" : "sm:pt-1"}`}
            >
              {formatDate(post.date)}
            </time>
            <div className="min-w-0">
              <Heading className="font-serif text-[1.375rem] leading-snug tracking-[-0.005em] text-balance transition-colors group-hover:text-accent">
                {post.title}
              </Heading>
              <p className="mt-1.5 leading-relaxed text-pretty text-muted">{post.excerpt}</p>
            </div>
            <ArrowRightIcon
              size={18}
              className="mt-1.5 hidden self-start text-muted transition-[transform,color] group-hover:translate-x-1 group-hover:text-accent sm:block"
            />
          </Link>
        </li>
      ))}
    </ol>
  );
}
