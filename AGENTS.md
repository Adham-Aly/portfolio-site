<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## The resume: one document, two views

The PDF (`/resume.pdf`) and the page (`/resume`) are the same resume and must always be perfect 1:1 parallels: same sections, order, wording, dates, links and skills.

Any resume change the user asks for, however small, updates all of these together, in the same commit:

1. `resume/main_resume.tex`: the LaTeX source. Edit this first.
2. `public/resume.pdf`: rebuilt from that source, never edited or replaced any other way. From the repo root:

   ```sh
   out="$(mktemp -d)"
   tectonic -X compile resume/main_resume.tex --outdir "$out" && cp "$out/main_resume.pdf" public/resume.pdf
   ```

3. `src/lib/resume.ts`: the page's content, rendered by `src/app/resume/page.tsx`. Also check that the `description` in `page.tsx` is still true.

Then check the result:

- Look at the rendered PDF: one page, nothing clipped or overflowing.
- Run the site and compare the text of `/resume` with `pdftotext -layout public/resume.pdf -`. Every piece of text on one must be on the other, word for word and in the same order. The only differences allowed are the page's "PDF version" link, the PDF's separators (`|`, `—` after a title, `:` after a skill group) and its bullets and line breaks, and which side of a title the dates, place or stack sit on.
- Compare the page's links with `pdfinfo -url public/resume.pdf`: same URLs, same order, apart from "PDF version".
