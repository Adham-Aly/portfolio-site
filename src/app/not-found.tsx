import type { Metadata } from "next";
import Link from "next/link";
import { BackIcon } from "@/components/pixel-icons";

// Next.js already marks not-found responses noindex.
export const metadata: Metadata = {
  title: "Page not found",
};

export default function NotFound() {
  return (
    <div className="page columns">
      <div>
        <h1 className="text-[2.125rem] leading-[1.1] font-normal tracking-[-0.012em] sm:text-[2.75rem]">
          Page not found
        </h1>
        <p className="mt-4 text-muted">This page could not be found.</p>
        <p className="mt-8">
          <Link href="/" className="pixel-button">
            <BackIcon />
            Home
          </Link>
        </p>
      </div>
    </div>
  );
}
