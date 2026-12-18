import type { Metadata } from "next";
import { Fragment } from "react";
import { Entry, Section } from "@/components/entry";
import { JsonLd } from "@/components/json-ld";
import { resume, type ContactItem, type ResumeSection, type SkillGroup } from "@/lib/resume";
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
  return (
    <div className="page">
      <JsonLd data={resumeJsonLd(description)} />

      <header className="columns lg:grid-rows-[auto_1fr]">
        <h1 className="text-[2.125rem] leading-[1.1] font-normal tracking-[-0.012em] sm:text-[2.75rem]">
          {resume.name}
        </h1>
        <ul className="margin mt-4 flex flex-wrap gap-x-[1.2em] gap-y-1 text-[0.9375rem] leading-snug text-muted lg:row-span-2 lg:mt-0 lg:block lg:space-y-1.5 lg:pt-[0.6rem]">
          {resume.contact.map((item, index) => (
            <li key={index} className="min-w-0 wrap-anywhere">
              <Contact item={item} />
            </li>
          ))}
        </ul>
        <p className="mt-5">
          <a
            href={siteConfig.links.resumePdf}
            target="_blank"
            rel="noopener noreferrer"
            className="control"
          >
            PDF version
          </a>
        </p>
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
 * Skill groups: labels down the left, each with its skills beside it, across
 * the full width so a group takes no more than two lines. Stacked on phones.
 */
function Skills({ groups }: { groups: SkillGroup[] }) {
  return (
    <div className="columns">
      <dl className="full grid gap-y-4 sm:grid-cols-[fit-content(14rem)_minmax(0,1fr)] sm:gap-x-8 sm:gap-y-2">
        {groups.map((group) => (
          <div key={group.label} className="sm:col-span-2 sm:grid sm:grid-cols-subgrid">
            <dt className="font-semibold">{group.label}</dt>
            <dd className="text-pretty text-body">
              {group.skills.map((skill, index) => (
                <Fragment key={index}>
                  {index > 0 ? " " : null}
                  {/* Lines break between skills, not inside one. */}
                  <span className="inline-block">
                    {skill}
                    {index < group.skills.length - 1 ? "," : null}
                  </span>
                </Fragment>
              ))}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

function Contact({ item }: { item: ContactItem }) {
  if (typeof item === "string") return item;
  // Web links open in a new tab, as they do across the site; mailto: doesn't.
  const newTab = item.href.startsWith("http")
    ? { target: "_blank", rel: "noopener noreferrer" }
    : {};
  return (
    <a href={item.href} {...newTab} className="title-link">
      {item.text}
    </a>
  );
}

const slug = (text: string) =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
