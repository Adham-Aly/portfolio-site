export type Post = {
  slug: string;
  title: string;
  // ISO date (yyyy-mm-dd).
  date: string;
  excerpt: string;
};

// Describes the blog section itself (its meta description and structured
// data) — distinct from the site-wide intro in src/lib/site.ts, which
// describes the person rather than this one section.
export const blogDescription =
  "My Writings and Notes.";

// Registry used by the blog index. Each post also has its own page under
// src/app/blog/<slug>/page.tsx — add a folder there and an entry here to
// publish a new post.
export const posts: Post[] = [
  {
    slug: "backpropagation",
    title: "Backpropagation",
    date: "2026-12-06",
    excerpt:
      "Backpropagation is the process through which we obtain the components of the gradient vector for a specific per-example cost function.",
  },
  {
    slug: "gradient-descent",
    title: "Gradient Descent",
    date: "2026-12-06",
    excerpt: "Work in progress.",
  },
  {
    slug: "human-like-chess",
    title: "Teaching a Transformer to Play Chess Like a Human",
    date: "2026-11-19",
    excerpt:
      "Chess engines are too strong to learn from, and weakened ones still don't play like people. So I'm training a transformer on Lichess games to play like a real human at a chosen rating.",
  },
  {
    slug: "hello-world",
    title: "Hello World",
    date: "2026-07-15",
    excerpt:
      "A first note on why this blog exists and what I plan to write about here.",
  },
];

/**
 * Newest first. Posts published on the same day keep their registry order,
 * so list the later one first.
 */
export function postsNewestFirst(): Post[] {
  return [...posts].sort((a, b) => b.date.localeCompare(a.date));
}

export function getPost(slug: string): Post | undefined {
  return posts.find((post) => post.slug === slug);
}

// Formats an ISO date without timezone drift (parses the parts as UTC).
export function formatDate(iso: string): string {
  const [year, month, day] = iso.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day)).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  });
}
