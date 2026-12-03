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
| Routing, `X-Robots-Tag: noindex`, caching of hashed snapshot assets | `next.config.ts` |
| Generated output excluded from lint | `eslint.config.mjs` |
| Kept out of Tailwind class detection, so the live CSS is unchanged | `src/app/globals.css` |

URLs:

- `/design-vetting/3/blog/some-post` opens the viewer on design 3 at
  `/blog/some-post`. The address bar follows navigation inside the design, so
  any view can be shared, and switching designs keeps the current page. Plain
  `/design-vetting` opens design 1.
- `/design-vetting/snapshots/03/blog/some-post` is the bare snapshot, which
  is what the iframe loads.

`public/` serves files only at their exact path, so `next.config.ts` rewrites
each snapshot page URL to its exported `page.html`. URLs with a trailing slash
redirect to the slash-less form first, as on the rest of the site. Unknown
paths inside a snapshot get that design's own `404.html` (with status 200: a
static file served by a rewrite cannot carry a 404 status). Every design links
the site's single `/resume.pdf`, so no snapshot carries its own copy.

## The switcher

A 6px dot at the bottom centre (a 40 × 30px target, 48 × 44px on touch
screens). Clicking or tapping it expands it into previous / 1–10 / next: one
row on wider screens, two rows of five on phones. It collapses on Escape, on any
press outside it (the press still reaches the design), or when focus moves into
the design. Keys act only while focus is inside the switcher: arrows,
Home / End and 1–9, 0 switch designs. Nothing listens to keys typed in a design.

## Refreshing a snapshot

After a `design/NN` branch changes:

```sh
node scripts/design-vetting/build-snapshots.mts 03   # one design
node scripts/design-vetting/build-snapshots.mts      # all design/NN branches
```

The script needs Node 23.6 or later (it runs TypeScript natively), git, npm and
tar. It builds each branch from `git archive` in a temporary directory, so the
branches and their worktrees are never touched. Export-only settings (`output:
"export"`, the basePath) are applied only to that copy, and fixes to the
exported files only to the output: `noindex` on every page, a file extension
and the missing basePath for generated metadata images (Next 16.5 links them
from the root, or from the live domain for `og:image`), and a check that no
asset reference escapes the snapshot. Commit the regenerated
`public/design-vetting/snapshots/` and `snapshots.json` afterwards. The
script's header comment documents each step. The viewer expects exactly ten
designs (`COUNT` in `public/design-vetting/index.html`).
