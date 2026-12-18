import type { Metadata } from "next";
import Link from "next/link";

// Next.js already marks not-found responses noindex.
export const metadata: Metadata = {
  title: "Page not found",
};

export default function NotFound() {
  return (
    <div className="page">
      <h1 className="page-title">Page not found</h1>
      <p className="mt-1 text-muted">This page could not be found.</p>
      <p className="mt-4">
        <Link href="/" className="control">
          ← Home
        </Link>
      </p>
    </div>
  );
}
