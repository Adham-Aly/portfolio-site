# Design vetting (temporary)

`/design-vetting` lets reviewers flip through the ten candidate redesigns
(`design/01` … `design/10`) on the live domain, without deploying the branches.

Everything lives in **one commit**. Once a design is chosen:

```sh
git revert <design-vetting commit>
git merge design/NN
```

## How it works

| Piece | Path |
| --- | --- |
| Viewer: a full-screen iframe plus the switcher dot | `public/design-vetting/index.html` |
| Static export of each branch, built with `basePath` `/design-vetting/snapshots/NN` | `public/design-vetting/snapshots/NN/` |
| Source commit of each snapshot | `scripts/design-vetting/snapshots.json` |
| Routing and `X-Robots-Tag: noindex` | `next.config.ts` |
| Generated output excluded from lint | `eslint.config.mjs` |
| Kept out of Tailwind class detection, so the live CSS is unchanged | `src/app/globals.css` |

URLs:

- `/design-vetting/3/blog/some-post` opens the viewer on design 3 at
  `/blog/some-post`. The address bar follows navigation inside the design, so
  any view can be shared. Plain `/design-vetting` opens design 1.
- `/design-vetting/snapshots/03/blog/some-post` is the bare snapshot, which
  is what the iframe loads.

`public/` serves files only at their exact path, so `next.config.ts` rewrites
each snapshot page URL to its exported `page.html`. URLs with a trailing slash
redirect to the slash-less form first, as on the rest of the site. Unknown
paths inside a snapshot get that design's own `404.html`, and
`…/resume.pdf` is served from the site's single `/resume.pdf`.

## Refreshing a snapshot

After a `design/NN` branch changes:

```sh
node scripts/design-vetting/build-snapshots.mts 03   # one design
node scripts/design-vetting/build-snapshots.mts      # all design/NN branches
```

The script needs Node 23.6 or later (it runs TypeScript natively), git and
tar. It builds each branch from `git archive` in a temporary directory, so the
branches and their worktrees are never touched. Export-only settings (`output:
"export"`, the basePath, `noindex`) are applied only to that copy. Commit the
regenerated `public/design-vetting/snapshots/` afterwards. The script's header
comment documents each step. The viewer expects exactly ten designs (`COUNT` in
`public/design-vetting/index.html`).
