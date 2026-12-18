import { Brand } from "@/components/brand";
import { NavLink } from "@/components/nav-link";
import { siteConfig } from "@/lib/site";

const { github, linkedin, resume, email } = siteConfig.links;

const internal = [
  { label: "Blog", href: "/blog" },
  { label: "Resume", href: resume },
];

const external = [
  { label: "GitHub", href: github },
  { label: "LinkedIn", href: linkedin },
];

export function SiteHeader() {
  return (
    <header className="page flex flex-wrap items-baseline justify-between gap-x-8 gap-y-1 pt-5 pb-5 sm:pt-7 sm:pb-6">
      <Brand />
      <nav aria-label="Main" className="w-full sm:w-auto">
        <ul className="flex flex-wrap justify-between gap-x-2 gap-y-1 text-[0.9375rem] sm:justify-start sm:gap-x-[1.1em] sm:text-[1rem]">
          {internal.map((link) => (
            <li key={link.label}>
              <NavLink href={link.href} className="control">
                {link.label}
              </NavLink>
            </li>
          ))}
          {external.map((link) => (
            <li key={link.label}>
              <a href={link.href} target="_blank" rel="noopener noreferrer" className="control">
                {link.label}
              </a>
            </li>
          ))}
          <li>
            <a href={`mailto:${email}`} className="control">
              Email
            </a>
          </li>
        </ul>
      </nav>
    </header>
  );
}
