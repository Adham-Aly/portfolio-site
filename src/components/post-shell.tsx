import Link from "next/link";
import type { ReactNode } from "react";
import { JsonLd } from "@/components/json-ld";
import { formatDate, type Post } from "@/lib/posts";
import { postJsonLd } from "@/lib/structured-data";

/**
 * The frame every post shares: title and date, structured data, the text
 * (children are its blocks), and the way back.
 */
export function PostShell({ post, children }: { post: Post; children: ReactNode }) {
  return (
    <article className="page">
      <JsonLd data={postJsonLd(post)} />

      <header>
        <h1 className="page-title text-balance">{post.title}</h1>
        <p className="mt-0.5 text-[0.9375rem] text-muted italic">
          <time dateTime={post.date}>{formatDate(post.date)}</time>
        </p>
      </header>

      <div className="prose mt-4">{children}</div>

      <footer className="mt-8">
        <p className="border-t border-line-strong pt-3">
          <Link href="/blog" className="control">
            ← Back to blog
          </Link>
        </p>
      </footer>
    </article>
  );
}
