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

      <header className="flex flex-wrap items-baseline gap-x-4">
        <h1 className="page-title">Blog</h1>
        <p className="text-muted italic">Notes, writing, and the occasional deep dive.</p>
      </header>

      <div className="mt-2.5 border-t border-line-strong pt-3.5">
        <PostList />
      </div>
    </div>
  );
}
