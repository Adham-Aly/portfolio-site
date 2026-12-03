import Link from "next/link";
import { GitHubIcon, LinkedInIcon, MailIcon, Mark } from "@/components/icons";
import { NavLink } from "@/components/nav-link";
import { ThemeToggle } from "@/components/theme-toggle";
import { siteConfig } from "@/lib/site";

const { github, linkedin, resume, email } = siteConfig.links;

const iconLinks = [
  { label: "GitHub", href: github, Icon: GitHubIcon },
  { label: "LinkedIn", href: linkedin, Icon: LinkedInIcon },
  { label: "Email", href: `mailto:${email}`, Icon: MailIcon },
];

const textLink =
  "rounded-full px-3 py-1.5 text-sm text-muted transition-colors hover:bg-surface hover:text-foreground aria-[current=page]:text-foreground";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-(--header) backdrop-blur-md backdrop-saturate-150">
      <div className="mx-auto flex h-15 max-w-5xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link
          href="/"
          className="-ml-1 flex items-center gap-2.5 rounded-md px-1 py-1 text-[0.9375rem] font-semibold tracking-tight"
        >
          <Mark size={26} />
          {siteConfig.name}
        </Link>

        <nav aria-label="Main">
          <ul className="flex items-center gap-0.5 sm:gap-1">
            <li>
              <NavLink href="/blog" className={textLink}>
                Blog
              </NavLink>
            </li>
            <li>
              <a
                href={resume}
                target="_blank"
                rel="noopener noreferrer"
                className={textLink}
              >
                Resume
              </a>
            </li>
            <li aria-hidden="true" className="mx-1.5 hidden h-4 w-px bg-line-strong sm:block" />
            {iconLinks.map(({ label, href, Icon }) => (
              <li key={label} className="hidden sm:block">
                <a
                  href={href}
                  aria-label={label}
                  title={label}
                  {...(href.startsWith("mailto:")
                    ? {}
                    : { target: "_blank", rel: "noopener noreferrer" })}
                  className="grid size-9 place-items-center rounded-full text-muted transition-colors hover:bg-surface hover:text-foreground"
                >
                  <Icon size={16} />
                </a>
              </li>
            ))}
            <li>
              <ThemeToggle />
            </li>
          </ul>
        </nav>
      </div>
    </header>
  );
}
