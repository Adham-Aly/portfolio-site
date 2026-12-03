import { ArrowUpIcon } from "@/components/icons";
import { siteConfig } from "@/lib/site";

const { github, linkedin, resume, email } = siteConfig.links;

const links = [
  { label: "GitHub", href: github },
  { label: "LinkedIn", href: linkedin },
  { label: "Resume", href: resume },
  { label: "Email", href: `mailto:${email}` },
];

export function SiteFooter() {
  return (
    <footer className="mt-24 border-t border-line">
      <div className="mx-auto flex max-w-5xl flex-col gap-5 px-4 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm">
          {links.map((link) => (
            <li key={link.label}>
              <a
                href={link.href}
                {...(link.href.startsWith("mailto:")
                  ? {}
                  : { target: "_blank", rel: "noopener noreferrer" })}
                className="text-muted transition-colors hover:text-foreground"
              >
                {link.label}
              </a>
            </li>
          ))}
        </ul>
        <a
          href="#top"
          className="group inline-flex items-center gap-1.5 self-start font-mono text-xs text-muted transition-colors hover:text-foreground sm:self-auto"
        >
          <ArrowUpIcon size={13} className="transition-transform group-hover:-translate-y-0.5" />
          Back to top
        </a>
      </div>
    </footer>
  );
}
