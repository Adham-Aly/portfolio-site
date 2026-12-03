import type { Metadata } from "next";
import Link from "next/link";
import { Entry, Section } from "@/components/entry";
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

export default function Home() {
  return (
    <div className="page">
      <JsonLd data={homeJsonLd()} />

      <div className="columns">
        <p className="text-[1.3125rem] leading-[1.45] text-pretty sm:text-[1.5rem]">
          {siteConfig.tagline}
        </p>
      </div>

      <div className="columns mt-12 sm:mt-16">
        <LossLandscape />
      </div>

      <Section id="now" title="Currently Working On">
        {currentWork.map((work) => (
          <Entry
            key={work.title}
            title={work.title}
            subtitle={work.subtitle}
            notes={[
              work.stack.join(" · "),
              ...(work.postSlug
                ? [
                    <Link key="post" href={`/blog/${work.postSlug}`} className="link">
                      Read more
                    </Link>,
                  ]
                : []),
            ]}
            highlights={work.highlights}
          />
        ))}
      </Section>

      <Section id="experience" title="Experience">
        {experience.map((role) => (
          <Entry
            key={`${role.role}-${role.organization}`}
            title={role.role}
            href={role.href}
            subtitle={`${role.organization} · ${role.location}`}
            notes={[role.period]}
            highlights={role.highlights}
          />
        ))}
      </Section>

      <Section id="projects" title="Projects">
        {projects.map((project) => (
          <Entry
            key={project.title}
            title={project.title}
            href={project.href}
            subtitle={project.subtitle}
            notes={[
              project.stack.join(" · "),
              ...(project.repo
                ? [
                    <a
                      key="repo"
                      href={project.repo}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="link"
                    >
                      Source
                    </a>,
                  ]
                : []),
            ]}
            highlights={project.highlights}
          />
        ))}
      </Section>

      <Section id="blog" title="Blog">
        <PostList headingLevel="h3" />
      </Section>
    </div>
  );
}
