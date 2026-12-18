import Link from "next/link";
import { formatDate, postsNewestFirst } from "@/lib/posts";

/** Every post, newest first: title and date on a line, over the excerpt. */
export function PostList() {
  return (
    <ol className="space-y-3.5">
      {postsNewestFirst().map((post) => (
        <li key={post.slug}>
          <div className="flex flex-wrap items-baseline justify-between gap-x-4">
            <h2 className="text-balance font-semibold">
              <Link href={`/blog/${post.slug}`} className="title-link">
                {post.title}
              </Link>
            </h2>
            <time dateTime={post.date} className="text-[0.875rem] text-muted">
              {formatDate(post.date)}
            </time>
          </div>
          <p className="text-[1rem] text-pretty text-body">{post.excerpt}</p>
        </li>
      ))}
    </ol>
  );
}
