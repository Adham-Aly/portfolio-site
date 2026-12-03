import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowLeftIcon } from "@/components/icons";
import { JsonLd } from "@/components/json-ld";
import { formatDate, type Post } from "@/lib/posts";
import { siteConfig } from "@/lib/site";
import { postJsonLd } from "@/lib/structured-data";

function BackToBlog({ children }: { children: ReactNode }) {
  return (
    <Link
      href="/blog"
      className="group inline-flex items-center gap-1.5 font-mono text-xs text-muted transition-colors hover:text-foreground"
    >
      <ArrowLeftIcon
        size={14}
        className="transition-transform group-hover:-translate-x-0.5"
      />
      {children}
    </Link>
  );
}

/**
 * The frame every post shares: header, structured data, the reading column
 * (children are its blocks; give a figure the `wide` class to break out of
 * it), and the way back.
 */
export function PostShell({ post, children }: { post: Post; children: ReactNode }) {
  return (
    <article className="mx-auto max-w-5xl px-4 sm:px-6">
      <JsonLd data={postJsonLd(post)} />

      <header className="article-grid pt-10 sm:pt-16">
        <div>
          <BackToBlog>Blog</BackToBlog>
          <h1 className="mt-6 font-serif text-[clamp(2.25rem,6vw,3.25rem)] leading-[1.06] font-normal tracking-[-0.02em] text-balance">
            {post.title}
          </h1>
          <p className="mt-5 text-lg leading-relaxed text-pretty text-muted">{post.excerpt}</p>
          <p className="mt-6 flex flex-wrap items-center gap-x-3 gap-y-1 border-y border-line py-3 font-mono text-xs text-muted">
            <span>{siteConfig.name}</span>
            <span aria-hidden="true" className="text-line-strong">
              /
            </span>
            <time dateTime={post.date}>{formatDate(post.date)}</time>
          </p>
        </div>
      </header>

      <div className="article-grid prose mt-10">{children}</div>

      <footer className="article-grid mt-16">
        <div className="border-t border-line pt-6">
          <BackToBlog>Back to blog</BackToBlog>
        </div>
      </footer>
    </article>
  );
}
