/**
 * Regenerates the static snapshots that /design-vetting embeds.
 *
 *   node scripts/design-vetting/build-snapshots.mts          # every design/NN branch
 *   node scripts/design-vetting/build-snapshots.mts 03 7     # just design/03 and design/07
 *
 * For each local `design/NN` branch this:
 *
 *   1. extracts the branch's committed tree (`git archive`) into a throwaway
 *      directory under the OS temp dir. The branch, and any worktree it is
 *      checked out in, is only ever read, never written;
 *   2. applies export-only tweaks to that copy (never to the branch):
 *      - wraps next.config with `output: "export"`, a `basePath` of
 *        /design-vetting/snapshots/NN, unoptimized images, and a build ID
 *        derived from the commit (so an unchanged branch rebuilds identically);
 *      - drops the copy's sitemap and robots routes, so no snapshot publishes
 *        crawler files;
 *      - marks the remaining metadata routes (manifest, OG card, icons)
 *        `force-static`, which `output: "export"` requires;
 *   3. installs the branch's own lockfile (`npm ci`) and runs `next build`
 *      with no NEXT_PUBLIC_* / Vercel environment, as a production build of
 *      the branch would see;
 *   4. post-processes the export: every page gets a `noindex` robots meta tag,
 *      and the resume PDF is dropped when it is identical to the live one,
 *      because next.config.ts routes the snapshot's copy to /resume.pdf;
 *   5. replaces public/design-vetting/snapshots/NN with the result and records
 *      the source commit in scripts/design-vetting/snapshots.json.
 *
 * Vercel only builds `main`, so the generated output is committed. Requires
 * Node 23.6+ (runs TypeScript natively), git and tar on PATH.
 */
import { spawnSync } from "node:child_process";
import {
  appendFileSync,
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  renameSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const repoRoot = path.resolve(import.meta.dirname, "../..");
const snapshotsDir = path.join(repoRoot, "public/design-vetting/snapshots");
const provenanceFile = path.join(import.meta.dirname, "snapshots.json");
const basePathFor = (id: string) => `/design-vetting/snapshots/${id}`;

/** Keyed by branch name; integer-like keys ("10") would defeat the sort order. */
type Provenance = Record<string, { commit: string; subject: string }>;

function run(command: string, args: string[], options: { cwd?: string; env?: NodeJS.ProcessEnv } = {}) {
  const result = spawnSync(command, args, {
    cwd: options.cwd ?? repoRoot,
    env: options.env ?? process.env,
    stdio: ["ignore", "pipe", "inherit"],
    encoding: "utf8",
    maxBuffer: 64 * 1024 * 1024,
  });
  if (result.status !== 0) {
    if (result.stdout) process.stderr.write(result.stdout);
    throw new Error(`${command} ${args.join(" ")} exited with ${result.status ?? result.signal}`);
  }
  return result.stdout.trim();
}

function listDesignBranches(): string[] {
  return run("git", ["for-each-ref", "--format=%(refname:short)", "refs/heads/design/"])
    .split("\n")
    .map((ref) => /^design\/(\d{2})$/.exec(ref)?.[1])
    .filter((id): id is string => id !== undefined)
    .sort();
}

function walk(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    return entry.isDirectory() ? walk(full) : [full];
  });
}

function sizeOf(dir: string): number {
  return walk(dir).reduce((total, file) => total + statSync(file).size, 0);
}

/** Applies the export-only configuration to the throwaway copy of a branch. */
function prepareForExport(site: string, id: string, commit: string) {
  const configName = readdirSync(site).find((name) => /^next\.config\.(ts|mts|js|mjs|cjs)$/.test(name));
  if (!configName) throw new Error(`design/${id} has no next.config file`);
  const extension = path.extname(configName);
  renameSync(path.join(site, configName), path.join(site, `next.config.base${extension}`));
  writeFileSync(
    path.join(site, "next.config.ts"),
    `import type { NextConfig } from "next";
import base from "./next.config.base";

type ConfigFactory = (phase: string, context: { defaultConfig: NextConfig }) => NextConfig | Promise<NextConfig>;

export default async function exportConfig(phase: string, context: { defaultConfig: NextConfig }) {
  const resolved: NextConfig =
    typeof base === "function" ? await (base as ConfigFactory)(phase, context) : (base as NextConfig);
  return {
    ...resolved,
    output: "export",
    basePath: ${JSON.stringify(basePathFor(id))},
    trailingSlash: false,
    images: { ...resolved.images, unoptimized: true },
    // Reproducible output: rebuilding an unchanged branch changes no files.
    generateBuildId: () => ${JSON.stringify(`${id}-${commit.slice(0, 12)}`)},
  } satisfies NextConfig;
}
`,
  );

  const appDir = ["src/app", "app"].map((dir) => path.join(site, dir)).find((dir) => existsSync(dir));
  if (!appDir) throw new Error(`design/${id} has no app directory`);

  // Crawler files have no business inside a snapshot.
  for (const name of readdirSync(appDir)) {
    if (/^(sitemap|robots)\.[cm]?[jt]sx?$/.test(name)) rmSync(path.join(appDir, name));
  }
  for (const name of ["robots.txt", "sitemap.xml"]) {
    rmSync(path.join(site, "public", name), { force: true });
  }

  // `output: "export"` refuses metadata route handlers that are not explicitly static.
  for (const file of walk(appDir)) {
    if (!/^(manifest|opengraph-image|twitter-image|icon|apple-icon)\d*\.[cm]?[jt]sx?$/.test(path.basename(file))) {
      continue;
    }
    if (!/export\s+const\s+dynamic\b/.test(readFileSync(file, "utf8"))) {
      appendFileSync(file, '\nexport const dynamic = "force-static";\n');
    }
  }
}

function buildEnv(): NodeJS.ProcessEnv {
  const env: Record<string, string | undefined> = { NEXT_TELEMETRY_DISABLED: "1" };
  for (const [key, value] of Object.entries(process.env)) {
    if (key.startsWith("NEXT_PUBLIC_") || key.startsWith("VERCEL") || key === "NODE_ENV") continue;
    env[key] = value;
  }
  // `next build` sets NODE_ENV itself.
  return env as NodeJS.ProcessEnv;
}

const noindexMeta = '<meta name="robots" content="noindex, nofollow"/>';

/** Makes the exported files fit for embedding under /design-vetting. */
function postProcess(out: string, id: string) {
  for (const required of ["index.html", "404.html"]) {
    if (!existsSync(path.join(out, required))) throw new Error(`design/${id}: export has no ${required}`);
  }

  const basePath = basePathFor(id);
  const withBasePath = (url: string) =>
    url.startsWith("/") && !url.startsWith("//") && !url.startsWith(`${basePath}/`) && url !== basePath
      ? `${basePath}${url === "/" ? "" : url}`
      : url;

  // Next 16 leaves generated (.tsx) metadata image links without the basePath:
  // `href="/apple-icon?…"` in the HTML, plus the same link in the RSC payloads
  // (plain and string-escaped) that client-side navigation renders the head from.
  const unprefixedImageLink =
    /((?:href|src)(?:="|\\?":\\?"))\/((?:apple-icon|icon|opengraph-image|twitter-image)\d*)(?=[?"\\])/g;
  const prefixImageLinks = (text: string) =>
    text.replace(unprefixedImageLink, (match, attribute: string, name: string) =>
      existsSync(path.join(out, name)) ? `${attribute}${basePath}/${name}` : match,
    );

  for (const file of walk(out).filter((name) => name.endsWith(".txt"))) {
    const text = readFileSync(file, "utf8");
    const fixed = prefixImageLinks(text);
    if (fixed !== text) writeFileSync(file, fixed);
  }

  for (const file of walk(out).filter((name) => name.endsWith(".html"))) {
    const html = prefixImageLinks(readFileSync(file, "utf8"))
      .replace(/<meta name="(robots|googlebot)" content="[^"]*"\/>/g, "")
      .replace(/<head>/, `<head>${noindexMeta}`);
    if (!html.includes(noindexMeta)) throw new Error(`design/${id}: could not mark ${file} noindex`);
    writeFileSync(file, html);
  }

  // Web app manifests are written by hand with root-relative URLs.
  for (const file of walk(out).filter((name) => /\.webmanifest$|manifest\.json$/.test(name))) {
    const manifest = JSON.parse(readFileSync(file, "utf8"));
    for (const key of ["start_url", "scope"]) {
      if (typeof manifest[key] === "string") manifest[key] = withBasePath(manifest[key]);
    }
    for (const list of ["icons", "screenshots", "shortcuts"]) {
      for (const entry of manifest[list] ?? []) {
        if (typeof entry.src === "string") entry.src = withBasePath(entry.src);
        if (typeof entry.url === "string") entry.url = withBasePath(entry.url);
      }
    }
    writeFileSync(file, JSON.stringify(manifest));
  }

  // Every design links the same PDF; next.config.ts serves /resume.pdf for it.
  const resume = path.join(out, "resume.pdf");
  const liveResume = path.join(repoRoot, "public/resume.pdf");
  if (existsSync(resume)) {
    if (existsSync(liveResume) && readFileSync(resume).equals(readFileSync(liveResume))) {
      rmSync(resume);
    } else {
      console.warn(`  design/${id} ships its own resume.pdf; keeping the snapshot's copy.`);
    }
  }
}

function buildSnapshot(id: string): Provenance[string] {
  const branch = `design/${id}`;
  const commit = run("git", ["rev-parse", "--verify", `${branch}^{commit}`]);
  const subject = run("git", ["log", "-1", "--format=%s", commit]);
  const scratch = mkdtempSync(path.join(tmpdir(), `design-vetting-${id}-`));
  const site = path.join(scratch, "site");
  console.log(`\n▸ ${branch} @ ${commit.slice(0, 7)} — ${subject}`);

  try {
    mkdirSync(site);
    const archive = path.join(scratch, "tree.tar");
    run("git", ["archive", "--format=tar", `--output=${archive}`, commit]);
    run("tar", ["-xf", archive, "-C", site]);

    prepareForExport(site, id, commit);
    console.log("  installing dependencies…");
    run("npm", ["ci", "--no-audit", "--no-fund", "--prefer-offline", "--loglevel=error"], { cwd: site });
    console.log("  building static export…");
    run("npx", ["next", "build"], { cwd: site, env: buildEnv() });

    const out = path.join(site, "out");
    postProcess(out, id);

    const destination = path.join(snapshotsDir, id);
    rmSync(destination, { recursive: true, force: true });
    mkdirSync(snapshotsDir, { recursive: true });
    cpSync(out, destination, { recursive: true });
    console.log(`  ✓ ${(sizeOf(destination) / 1024 / 1024).toFixed(2)} MB → ${path.relative(repoRoot, destination)}`);
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }

  return { commit, subject };
}

const available = listDesignBranches();
const requested = process.argv.slice(2).map((arg) => arg.padStart(2, "0"));
const unknown = requested.filter((id) => !available.includes(id));
if (unknown.length > 0) {
  console.error(`No local branch for: ${unknown.map((id) => `design/${id}`).join(", ")}`);
  process.exit(1);
}
const ids = requested.length > 0 ? requested : available;
if (ids.length === 0) {
  console.error("No local design/NN branches found.");
  process.exit(1);
}

const provenance: Provenance = existsSync(provenanceFile)
  ? JSON.parse(readFileSync(provenanceFile, "utf8"))
  : {};
for (const id of ids) {
  provenance[`design/${id}`] = buildSnapshot(id);
  // Written after every design so an interrupted run still records what it replaced.
  const sorted = Object.fromEntries(Object.entries(provenance).sort(([a], [b]) => a.localeCompare(b)));
  writeFileSync(provenanceFile, `${JSON.stringify(sorted, null, 2)}\n`);
}

console.log(`\nSnapshots: ${(sizeOf(snapshotsDir) / 1024 / 1024).toFixed(2)} MB in ${path.relative(repoRoot, snapshotsDir)}`);
