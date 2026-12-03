import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeftIcon } from "@/components/icons";

// Next.js already marks not-found responses noindex.
export const metadata: Metadata = {
  title: "Page not found",
};

export default function NotFound() {
  return (
    <div className="mx-auto max-w-5xl px-4 pt-20 pb-10 sm:px-6 sm:pt-28">
      <p className="font-mono text-xs text-accent">404</p>
      <h1 className="mt-3 font-serif text-[clamp(2.5rem,8vw,4rem)] leading-none font-normal tracking-[-0.02em]">
        Page not found
      </h1>
      <p className="mt-5 max-w-md text-lg text-muted">
        This page could not be found.
      </p>
      <Link
        href="/"
        className="group mt-8 inline-flex items-center gap-1.5 font-mono text-xs text-muted transition-colors hover:text-foreground"
      >
        <ArrowLeftIcon size={14} className="transition-transform group-hover:-translate-x-0.5" />
        Home
      </Link>
    </div>
  );
}
