"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { siteConfig } from "@/lib/site";

/**
 * The name at the top of every page. On the home page it is the page's <h1>;
 * everywhere else it is a link home, set the same way.
 */
export function Brand() {
  const isHome = usePathname() === "/";
  const className = "text-[1.375rem] leading-tight font-semibold tracking-[-0.005em]";

  return isHome ? (
    <h1 className={className}>{siteConfig.name}</h1>
  ) : (
    <Link href="/" className={`${className} hover:text-link`}>
      {siteConfig.name}
    </Link>
  );
}
