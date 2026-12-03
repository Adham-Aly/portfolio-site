import Link from "next/link";
import { formatDate, posts } from "@/lib/posts";

/** Every post, newest first: title and excerpt, with the date in the margin. */
export function PostList({ headingLevel = "h2" }: { headingLevel?: "h2" | "h3" }) {
  const Heading = headingLevel;
  const sorted = [...posts].sort((a, b) => (a.date < b.date ? 1 : -1));

  return (
    <ol className="space-y-9 sm:space-y-10">
      {sorted.map((post) => (
        <li key={post.slug} className="columns">
          <Heading className="text-[1.1875rem] leading-snug font-semibold text-balance sm:text-[1.25rem]">
            <Link
              href={`/blog/${post.slug}`}
              className="underline decoration-line-strong decoration-1 underline-offset-[0.2em] transition-colors hover:text-link hover:decoration-current"
            >
              {post.title}
            </Link>
          </Heading>
          <time
            dateTime={post.date}
            className="margin mt-0.5 block text-[0.9375rem] text-muted lg:row-span-2 lg:mt-0 lg:pt-[0.25rem]"
          >
            {formatDate(post.date)}
          </time>
          <p className="mt-2 text-pretty text-body">{post.excerpt}</p>
        </li>
      ))}
    </ol>
  );
}
