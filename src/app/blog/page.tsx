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
    <div className="mx-auto max-w-5xl px-4 sm:px-6">
      <JsonLd data={blogJsonLd(blogDescription)} />

      <header className="pt-12 pb-10 sm:pt-20 sm:pb-14">
        <h1 className="font-serif text-[clamp(3rem,10vw,5.25rem)] leading-[0.95] font-normal tracking-[-0.025em]">
          Blog
        </h1>
        <p className="mt-5 max-w-xl text-lg leading-relaxed text-muted sm:text-xl">
          Notes, writing, and the occasional deep dive.
        </p>
      </header>

      <PostList />
    </div>
  );
}
