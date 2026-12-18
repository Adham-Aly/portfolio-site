<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## The resume: one document, two views, and a short list on the home page

The PDF (`/resume.pdf`) and the page (`/resume`) are the same resume and must always be perfect 1:1 parallels: same sections, order, wording, dates, links and skills. The home page list is a condensed version of the same projects and experience, not a third copy.

Any resume change the user asks for, however small, updates all of these together, in the same commit:

1. `resume/main_resume.tex`: the LaTeX source. Edit this first.
2. `public/resume.pdf`: rebuilt from that source, never edited or replaced any other way. From the repo root:

   ```sh
   out="$(mktemp -d)"
   tectonic -X compile resume/main_resume.tex --outdir "$out" && cp "$out/main_resume.pdf" public/resume.pdf
   ```

3. `src/lib/resume.ts`: the page's content, rendered by `src/app/resume/page.tsx`. Also check that the `description` in `page.tsx` is still true.

The home page list (`src/components/highlights.tsx`) changes in that same commit whenever a resume change adds, removes, renames or reorders a project or experience entry, or changes a fact or link its line uses. Otherwise leave it alone. Its rules:

- One line per entry, in the resume's order: projects, then experience. Education and skills stay off it.
- Each line is one short sentence, about 15 to 25 words, that fits on two lines of the desktop column. It starts with a past-tense verb and no "I" ("Built", "Co-founded", "Led"), then gives the name, what the thing is or does, and at most a telling detail or two.
- The name sits inside the sentence with its small icon from `src/components/marks.tsx` right before it: the project's own logo in one colour, or a plain drawing if it has none. One icon per line; a new entry needs a new one. The name is the link, to the same URL as the resume's title; with no link on the resume, it is plain text. The club and TriOlympiad links are the exception: they are only on the home page.
- Every fact comes from the resume, condensed. Never paste in a resume bullet, and never add a stack list, dates or extra detail.
- The introduction above the list (`tagline` in `src/lib/site.ts`) changes only if the user asks, or if a resume change makes it untrue. In that second case, point it out to them.

Then check the result:

- Look at the rendered PDF: one page, nothing clipped or overflowing.
- Run the site and compare the text of `/resume` with `pdftotext -layout public/resume.pdf -`. Every piece of text on one must be on the other, word for word and in the same order. The only differences allowed are the page's "PDF version" link, the PDF's separators (`|`, `—` after a title, `:` after a skill group) and its bullets and line breaks, and which side of a title the dates, place or stack sit on.
- Compare the page's links with `pdfinfo -url public/resume.pdf`: same URLs, same order, apart from "PDF version".
- Compare the home page list with `/resume`: every project and experience entry has its line, in the same order, every fact and name matches, and each line still has the format above. Look at it in the browser at desktop and phone widths.
