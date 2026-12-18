import type { Metadata } from "next";
import { Fragment } from "react";
import { Entry, Section } from "@/components/entry";
import { JsonLd } from "@/components/json-ld";
import { resume, type ContactLink as ContactLinkItem, type ResumeSection, type SkillGroup } from "@/lib/resume";
import { baseOpenGraph, baseTwitter } from "@/lib/seo";
import { siteConfig } from "@/lib/site";
import { resumeJsonLd } from "@/lib/structured-data";

const title = `Resume · ${siteConfig.name}`;

const description =
  "Resume of Adham Aly, a Computer Science student at the University of Toronto who builds language models, an LLM inference engine, and developer tools.";

export const metadata: Metadata = {
  title: "Resume",
  description,
  alternates: { canonical: "/resume" },
  openGraph: {
    ...baseOpenGraph,
    type: "profile",
    url: "/resume",
    title,
    description,
  },
  twitter: { ...baseTwitter, title, description },
};

export default function ResumePage() {
  const [place, ...links] = resume.contact;

  return (
    <div className="page text-[0.90625rem] leading-[1.42]">
      <JsonLd data={resumeJsonLd(description)} />

      <header className="flex flex-wrap items-baseline gap-x-3">
        <h1 className="page-title">{resume.name}</h1>
        <p className="text-muted">{place}</p>
        <p className="ml-auto text-[0.9375rem]">
          <a
            href={siteConfig.links.resumePdf}
            target="_blank"
            rel="noopener noreferrer"
            className="control"
          >
            PDF version
          </a>
        </p>
        <ul className="mt-0.5 flex w-full flex-wrap gap-x-4 text-[0.875rem] text-muted sm:justify-between">
          {links.map((link) => (
            <li key={link.href}>
              <ContactLink {...link} />
            </li>
          ))}
        </ul>
      </header>

      {resume.sections.map((section) => (
        <Section key={section.title} id={slug(section.title)} title={section.title}>
          <SectionBody section={section} />
        </Section>
      ))}
    </div>
  );
}

function SectionBody({ section }: { section: ResumeSection }) {
  switch (section.kind) {
    case "entries":
      return section.entries.map((entry, index) => (
        <Entry
          key={index}
          title={entry.title}
          href={entry.href}
          subtitle={entry.subtitle}
          notes={entry.notes}
          highlights={entry.bullets}
        />
      ));
    case "skills":
      return <Skills groups={section.groups} />;
  }
}

/**
 * Skill groups, a line or two each: labels down the left with their skills
 * beside them. On phones, the skills run on from the label instead.
 */
function Skills({ groups }: { groups: SkillGroup[] }) {
  return (
    <dl className="space-y-1.5 sm:grid sm:grid-cols-[auto_minmax(0,1fr)] sm:gap-x-2 sm:gap-y-[3px] sm:space-y-0">
      {groups.map((group) => (
        <div key={group.label} className="sm:col-span-2 sm:grid sm:grid-cols-subgrid">
          <dt className="font-semibold max-sm:mr-1.5 max-sm:inline">{group.label}</dt>
          <dd className="text-pretty text-body max-sm:inline">
            {group.skills.map((skill, index) => (
              <Fragment key={index}>
                {index > 0 ? " " : null}
                {/* Where there is room, lines break between skills, not inside one. */}
                <span className="sm:inline-block">
                  {skill}
                  {index < group.skills.length - 1 ? "," : null}
                </span>
              </Fragment>
            ))}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function ContactLink({ text, href }: ContactLinkItem) {
  // Web links open in a new tab, as they do across the site; mailto: doesn't.
  const newTab = href.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {};
  return (
    <a href={href} {...newTab} className="title-link">
      {text}
    </a>
  );
}

const slug = (text: string) =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
