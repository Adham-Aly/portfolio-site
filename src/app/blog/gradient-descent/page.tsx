import type { Metadata } from "next";
import { PostShell } from "@/components/post-shell";
import { getPost } from "@/lib/posts";
import { postMetadata } from "@/lib/seo";

const post = getPost("gradient-descent")!;

export const metadata: Metadata = postMetadata(post);

export default function GradientDescentPost() {
  return (
    <PostShell post={post}>
      <p>Work in progress</p>
    </PostShell>
  );
}
