import type { Metadata } from "next";
import { Entry, MetaLink, Section, Stack } from "@/components/entry";
import { FileIcon, GitHubIcon, LinkedInIcon, MailIcon } from "@/components/icons";
import { JsonLd } from "@/components/json-ld";
import { LossLandscape } from "@/components/loss-landscape";
import { PostList } from "@/components/post-list";
import { currentWork } from "@/lib/current-work";
import { experience } from "@/lib/experience";
import { projects } from "@/lib/projects";
import { siteConfig } from "@/lib/site";
import { homeJsonLd } from "@/lib/structured-data";

// Title, description, openGraph and twitter are all inherited from the root
// layout, which already describes the site as a whole. Only the canonical is
// page-specific.
export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

const { github, linkedin, resume, email } = siteConfig.links;

const contacts = [
  { label: "GitHub", href: github, Icon: GitHubIcon, external: true },
  { label: "LinkedIn", href: linkedin, Icon: LinkedInIcon, external: true },
  { label: "Resume", href: resume, Icon: FileIcon, external: true },
  { label: "Email", href: `mailto:${email}`, Icon: MailIcon, external: false },
];

const Dot = () => (
  <span aria-hidden="true" className="px-1.5 text-line-strong">
    ·
  </span>
);

export default function Home() {
  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6">
      <JsonLd data={homeJsonLd()} />

      <section className="grid items-center gap-10 pt-12 pb-16 sm:pt-16 sm:pb-20 lg:grid-cols-[minmax(0,1fr)_minmax(0,27rem)] lg:gap-14 lg:pt-24 lg:pb-24">
        <div>
          <h1 className="font-serif text-[clamp(3rem,10vw,5.25rem)] leading-[0.95] font-normal tracking-[-0.025em]">
            {siteConfig.name}
          </h1>
          <p className="mt-6 max-w-[34rem] text-lg leading-relaxed text-pretty text-body sm:text-xl sm:leading-relaxed">
            {siteConfig.tagline}
          </p>
          <ul className="mt-8 flex flex-wrap gap-2">
            {contacts.map(({ label, href, Icon, external }) => (
              <li key={label}>
                <a
                  href={href}
                  {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                  className="group inline-flex h-9 items-center gap-2 rounded-full border border-line-strong px-3.5 text-sm font-medium transition-colors hover:border-foreground hover:bg-foreground hover:text-background"
                >
                  <Icon size={15} className="text-muted transition-colors group-hover:text-background" />
                  {label}
                </a>
              </li>
            ))}
          </ul>
        </div>

        <LossLandscape />
      </section>

      <Section
        id="now"
        index="01"
        title="Currently Working On"
        aside={
          <p className="inline-flex items-center gap-2 font-mono text-[0.6875rem] text-muted">
            <span className="live-dot relative size-1.5 rounded-full bg-accent" />
            In progress
          </p>
        }
      >
        {currentWork.map((work) => (
          <Entry
            key={work.title}
            title={work.title}
            aside={<Stack items={work.stack} />}
            meta={
              <>
                <span className="italic">{work.subtitle}</span>
                {work.postSlug ? (
                  <span className="whitespace-nowrap">
                    <Dot />
                    <MetaLink href={`/blog/${work.postSlug}`}>Read more</MetaLink>
                  </span>
                ) : null}
              </>
            }
            highlights={work.highlights}
          />
        ))}
      </Section>

      <Section id="experience" index="02" title="Experience">
        {experience.map((role) => (
          <Entry
            key={`${role.role}-${role.organization}`}
            title={role.role}
            href={role.href}
            aside={
              <span className="font-mono text-xs whitespace-nowrap text-muted tabular-nums">
                {role.period}
              </span>
            }
            meta={
              <>
                {role.organization}
                <span className="whitespace-nowrap">
                  <Dot />
                  {role.location}
                </span>
              </>
            }
            highlights={role.highlights}
          />
        ))}
      </Section>

      <Section id="projects" index="03" title="Projects">
        {projects.map((project) => (
          <Entry
            key={project.title}
            title={project.title}
            href={project.href}
            aside={<Stack items={project.stack} />}
            meta={
              project.subtitle || project.repo ? (
                <>
                  {project.subtitle ? <span className="italic">{project.subtitle}</span> : null}
                  {project.repo ? (
                    <span className="whitespace-nowrap">
                      {project.subtitle ? <Dot /> : null}
                      <MetaLink href={project.repo} external>
                        Source
                      </MetaLink>
                    </span>
                  ) : null}
                </>
              ) : undefined
            }
            highlights={project.highlights}
          />
        ))}
      </Section>

      <Section
        id="writing"
        index="04"
        title="Blog"
        aside={
          <MetaLink href="/blog">
            <span className="text-sm">All posts</span>
          </MetaLink>
        }
      >
        <PostList headingLevel="h3" flush />
      </Section>
    </div>
  );
}

