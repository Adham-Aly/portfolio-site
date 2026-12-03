import type { NextConfig } from "next";

// Temporary: serves the /design-vetting viewer and the static design snapshots
// under public/design-vetting (see scripts/design-vetting/README.md). The whole
// thing is one commit, removed with `git revert` once a design is chosen.
const designVetting = "/design-vetting";
const snapshot = `${designVetting}/snapshots/:design(\\d{2})`;

const nextConfig: NextConfig = {
  async headers() {
    return [
      {
        source: `${designVetting}/:path*`,
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      },
      {
        // Generated metadata images are exported without a file extension.
        source: `${snapshot}/:image(opengraph-image|twitter-image|icon|apple-icon)`,
        headers: [{ key: "Content-Type", value: "image/png" }],
      },
    ];
  },
  async rewrites() {
    return {
      beforeFiles: [],
      // Checked after public/ files, so real snapshot assets are served as-is.
      afterFiles: [
        // The viewer: /design-vetting/3/blog/some-post shows design 3 at /blog/some-post.
        { source: designVetting, destination: `${designVetting}/index.html` },
        { source: `${designVetting}/:design(\\d{1,2})/:path*`, destination: `${designVetting}/index.html` },
        // Exported pages are emitted as `page.html`; public/ serving does not add the extension.
        { source: snapshot, destination: `${designVetting}/snapshots/:design/index.html` },
        { source: `${snapshot}/resume.pdf`, destination: "/resume.pdf" },
        { source: `${snapshot}/:path+`, destination: `${designVetting}/snapshots/:design/:path+.html` },
      ],
      // Anything else inside a snapshot gets that design's own 404 page.
      fallback: [
        { source: `${snapshot}/:path*`, destination: `${designVetting}/snapshots/:design/404.html` },
      ],
    };
  },
};

export default nextConfig;
