import Link from "next/link";
import type { ReactNode } from "react";
import { JsonLd } from "@/components/json-ld";
import { BackIcon } from "@/components/pixel-icons";
import { formatDate, type Post } from "@/lib/posts";
import { postJsonLd } from "@/lib/structured-data";

/**
 * The frame every post shares: title and date, structured data, the reading
 * column (children are its blocks; figures span the margin too on wide
 * screens), and the way back.
 */
export function PostShell({ post, children }: { post: Post; children: ReactNode }) {
  return (
    <article className="page">
      <JsonLd data={postJsonLd(post)} />

      <header className="columns">
        <div>
          <h1 className="text-[2.125rem] leading-[1.1] font-normal tracking-[-0.012em] text-balance sm:text-[2.75rem]">
            {post.title}
          </h1>
          <p className="mt-4 text-muted italic">
            <time dateTime={post.date}>{formatDate(post.date)}</time>
          </p>
        </div>
      </header>

      <div className="columns prose mt-10 sm:mt-12">{children}</div>

      <footer className="columns mt-14">
        <p className="border-t border-line pt-6">
          <Link href="/blog" className="pixel-button">
            <BackIcon />
            Back to blog
          </Link>
        </p>
      </footer>
    </article>
  );
}
