"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { siteConfig } from "@/lib/site";

/**
 * The name at the top of every page. On the home page it is the page's <h1>;
 * everywhere else it is a link home, set small so as to leave the title to the
 * page's own.
 */
export function Brand() {
  const isHome = usePathname() === "/";

  return isHome ? (
    <h1 className="mb-1 text-[2.75rem] leading-none font-semibold tracking-[-0.02em] sm:mb-0 sm:text-[3rem]">
      {siteConfig.name}
    </h1>
  ) : (
    <Link
      href="/"
      className="text-[1.25rem] leading-tight font-semibold tracking-[-0.005em] hover:text-link"
    >
      {siteConfig.name}
    </Link>
  );
}
