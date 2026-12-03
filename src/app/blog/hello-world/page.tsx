import type { Metadata } from "next";
import { PostShell } from "@/components/post-shell";
import { getPost } from "@/lib/posts";
import { postMetadata } from "@/lib/seo";

const post = getPost("hello-world")!;

export const metadata: Metadata = postMetadata(post);

export default function HelloWorldPost() {
  return (
    <PostShell post={post}>
      <p>
        Welcome, and thanks for stopping by. This is the first post on what I
        hope becomes a running log of the things I build, break, and learn
        along the way.
      </p>
      <p>
        I spend most of my time somewhere between machine learning, low-level
        systems, and open source, so expect notes on the projects I&rsquo;m
        working on, ideas I&rsquo;m still chewing on, and the occasional deep
        dive for when something finally clicks.
      </p>
      <p>More soon.</p>
    </PostShell>
  );
}
