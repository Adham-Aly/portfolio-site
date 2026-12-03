import { Brand } from "@/components/brand";
import { NavLink } from "@/components/nav-link";
import { siteConfig } from "@/lib/site";

const { github, linkedin, resume, email } = siteConfig.links;

const external = [
  { label: "Resume", href: resume },
  { label: "GitHub", href: github },
  { label: "LinkedIn", href: linkedin },
];

const navLink =
  "text-muted decoration-line-strong underline-offset-[0.2em] transition-colors hover:text-foreground hover:underline aria-[current=page]:text-foreground";

export function SiteHeader() {
  return (
    <header className="page flex flex-wrap items-baseline justify-between gap-x-10 gap-y-1.5 pt-7 pb-12 sm:pt-12 sm:pb-20">
      <Brand />
      <nav aria-label="Main" className="w-full sm:w-auto">
        <ul className="smallcaps flex flex-wrap justify-between gap-x-2 gap-y-1 text-[0.9375rem] sm:justify-start sm:gap-x-[1.1em] sm:text-[1.0625rem]">
          <li>
            <NavLink href="/blog" className={navLink}>
              Blog
            </NavLink>
          </li>
          {external.map((link) => (
            <li key={link.label}>
              <a href={link.href} target="_blank" rel="noopener noreferrer" className={navLink}>
                {link.label}
              </a>
            </li>
          ))}
          <li>
            <a href={`mailto:${email}`} className={navLink}>
              Email
            </a>
          </li>
        </ul>
      </nav>
    </header>
  );
}
