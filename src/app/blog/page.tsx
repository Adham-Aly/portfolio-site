import type { Metadata } from "next";
import { JsonLd } from "@/components/json-ld";
import { PostList } from "@/components/post-list";
import { blogDescription } from "@/lib/posts";
import { baseOpenGraph, baseTwitter } from "@/lib/seo";
import { siteConfig } from "@/lib/site";
import { blogJsonLd } from "@/lib/structured-data";

const title = `Blog · ${siteConfig.name}`;

export const metadata: Metadata = {
  title: "Blog",
  description: blogDescription,
  alternates: { canonical: "/blog" },
  openGraph: {
    ...baseOpenGraph,
    type: "website",
    url: "/blog",
    title,
    description: blogDescription,
  },
  twitter: { ...baseTwitter, title, description: blogDescription },
};

export default function BlogPage() {
  return (
    <div className="page">
      <JsonLd data={blogJsonLd(blogDescription)} />

      <header className="columns">
        <div>
          <h1 className="text-[2.125rem] leading-[1.1] font-normal tracking-[-0.012em] sm:text-[2.75rem]">
            Blog
          </h1>
          <p className="mt-3 text-muted italic">Notes, writing, and the occasional deep dive.</p>
        </div>
      </header>

      <div className="mt-12 border-t border-line pt-9 sm:mt-14 sm:pt-10">
        <PostList />
      </div>
    </div>
  );
}
