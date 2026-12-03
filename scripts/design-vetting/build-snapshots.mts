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
 *   4. post-processes the export (see `postProcess`): every page is marked
 *      `noindex`; generated metadata images get a file extension and the
 *      basePath Next leaves off their links; the client router stops sending
 *      the `rsc` request header, which Vercel would otherwise route on; the
 *      resume PDF is dropped, because next.config.ts serves the site's single
 *      /resume.pdf for it; and the result is checked for any URL that would
 *      escape the snapshot;
 *   5. replaces public/design-vetting/snapshots/NN with the result and records
 *      the source commit in scripts/design-vetting/snapshots.json.
 *
 * Vercel only builds `main`, so the generated output is committed. Requires
 * Node 23.6+ (runs TypeScript natively), git, npm and tar on PATH.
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
const textFile = /\.(html|txt|js|css|json|webmanifest|svg)$/;

/** Image type from the file's first bytes, for metadata images exported without an extension. */
function imageExtension(file: string): string {
  const head = readFileSync(file).subarray(0, 12);
  if (head.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return ".png";
  if (head[0] === 0xff && head[1] === 0xd8) return ".jpg";
  if (head.subarray(0, 4).toString() === "RIFF" && head.subarray(8, 12).toString() === "WEBP") return ".webp";
  throw new Error(`${file}: unrecognised image format`);
}

/**
 * Rewrites each row of an RSC payload (`<id>:<json>\n`, or `<id>:T<hex byte
 * length>,<text>` with no terminator), keeping text rows' length prefixes
 * correct. Throws if the payload does not parse, rather than guess.
 */
function mapRscRows(payload: Buffer, edit: (row: string) => string): Buffer {
  const parts: Buffer[] = [];
  let at = 0;
  while (at < payload.length) {
    const colon = payload.indexOf(":", at);
    if (colon === -1 || !/^[0-9a-f]*$/.test(payload.subarray(at, colon).toString())) {
      throw new Error(`unexpected RSC payload at byte ${at}`);
    }
    parts.push(payload.subarray(at, colon + 1));
    const textRow = /^T([0-9a-f]+),/.exec(payload.subarray(colon + 1, colon + 20).toString("latin1"));
    if (textRow) {
      const start = colon + 1 + textRow[0].length;
      const end = start + parseInt(textRow[1], 16);
      if (end > payload.length) throw new Error(`truncated RSC text row at byte ${at}`);
      const text = Buffer.from(edit(payload.subarray(start, end).toString("utf8")));
      parts.push(Buffer.from(`T${text.length.toString(16)},`), text);
      at = end;
    } else {
      const newline = payload.indexOf("\n", colon);
      const end = newline === -1 ? payload.length : newline + 1;
      parts.push(Buffer.from(edit(payload.subarray(colon + 1, end).toString("utf8"))));
      at = end;
    }
  }
  return Buffer.concat(parts);
}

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
  const count = (label: string, n: number) => n > 0 && console.log(`  patched ${n} × ${label}`);

  // 1. Generated (.tsx) metadata images are exported without a file extension
  //    (`opengraph-image`), which a static host serves as an untyped download.
  //    Give each its real extension.
  const renamed = new Map<string, string>();
  for (const name of readdirSync(out)) {
    if (!/^(apple-icon|icon|opengraph-image|twitter-image)\d*$/.test(name)) continue;
    const file = path.join(out, name);
    if (!statSync(file).isFile()) continue;
    const named = `${name}${imageExtension(file)}`;
    renameSync(file, path.join(out, named));
    renamed.set(name, named);
  }

  // 2. Next 16 links those images without the basePath: `href="/apple-icon?…"`
  //    for icons, and `https://<metadataBase>/opengraph-image?…` for the social
  //    cards, which would point every snapshot at the live site's image. The
  //    same links appear in the RSC payloads (plain and string-escaped) that
  //    client-side navigation renders the head from.
  const metadataImages = readdirSync(out).filter((name) =>
    /^(apple-icon|icon|opengraph-image|twitter-image)\d*(\.\w+)?$/.test(name),
  );
  const imageNames = [...new Set([...metadataImages, ...renamed.keys()])]
    .sort((a, b) => b.length - a.length)
    .map((name) => name.replace(/[.]/g, "\\."));
  // Only `href`/`content` values, as an HTML attribute or a (possibly
  // string-escaped) RSC prop, so JSON-LD and page text are never touched.
  const imageLink = new RegExp(
    String.raw`((?:href|content)(?:="|\\?"\s*:\s*\\?"))((?:https?://[^/"\\\s]+)?)/(${imageNames.join("|")})(?=[?"\\])`,
    "g",
  );
  let imageLinks = 0;
  const fixImageLinks = (text: string) =>
    imageNames.length === 0
      ? text
      : text.replace(imageLink, (_match, prefix: string, origin: string, name: string) => {
          imageLinks++;
          return `${prefix}${origin}${basePath}/${renamed.get(name) ?? name}`;
        });

  for (const file of walk(out)) {
    if (file.endsWith(".html")) {
      const text = readFileSync(file, "utf8");
      const fixed = fixImageLinks(text);
      if (fixed !== text) writeFileSync(file, fixed);
    } else if (file.endsWith(".txt")) {
      const payload = readFileSync(file);
      const fixed = mapRscRows(payload, fixImageLinks);
      if (!fixed.equals(payload)) writeFileSync(file, fixed);
    }
  }
  count("metadata image link", imageLinks);

  // 3. Every page is noindex, whatever the design asked for.
  for (const file of walk(out).filter((name) => name.endsWith(".html"))) {
    const html = readFileSync(file, "utf8")
      .replace(/<meta name="(robots|googlebot)" content="[^"]*"\/>/g, "")
      .replace(/<head>/, `<head>${noindexMeta}`);
    if (!html.includes(noindexMeta)) throw new Error(`design/${id}: could not mark ${file} noindex`);
    writeFileSync(file, html);
  }

  // 4. Web app manifests are written by hand with root-relative URLs.
  for (const file of walk(out).filter((name) => /\.webmanifest$|manifest\.json$/.test(name))) {
    const manifest = JSON.parse(readFileSync(file, "utf8"));
    for (const key of ["start_url", "scope"]) {
      if (typeof manifest[key] === "string") manifest[key] = withBasePath(manifest[key]);
    }
    for (const list of ["icons", "screenshots", "shortcuts"]) {
      for (const entry of manifest[list] ?? []) {
        for (const key of ["src", "url"]) {
          if (typeof entry[key] !== "string") continue;
          const [pathname, query] = entry[key].split(/(?=[?#])/);
          const name = pathname.replace(/^\//, "");
          entry[key] = withBasePath(renamed.has(name) ? `/${renamed.get(name)}${query ?? ""}` : entry[key]);
        }
      }
    }
    writeFileSync(file, JSON.stringify(manifest));
  }

  // 5. Every design links the same PDF at /resume.pdf, which the site already
  //    serves (and next.config.ts maps a snapshot-relative link to it).
  const resume = path.join(out, "resume.pdf");
  const liveResume = path.join(repoRoot, "public/resume.pdf");
  if (existsSync(resume)) {
    if (existsSync(liveResume) && readFileSync(resume).equals(readFileSync(liveResume))) {
      rmSync(resume);
    } else {
      console.warn(`  ! design/${id} ships its own resume.pdf; keeping the snapshot's copy.`);
    }
  }

  // 6. The exported client router still sends an `rsc: 1` header when it
  //    fetches a page's `.txt` payload. A static host ignores it, but Vercel
  //    routes the live app's requests on it: any request carrying it is
  //    rewritten to `<path>.rsc` (or `.segments/…`) before the filesystem is
  //    checked, so every client-side navigation inside a snapshot would miss
  //    and degrade to a full page load. Renaming the header in the snapshot's
  //    runtime makes these plain static-file requests, as on any static host.
  const rscHeader = /(\b[\w$]+=)"rsc"(,[\w$]+="next-action",[\w$]+="next-router-state-tree")/g;
  let rscHeaders = 0;
  for (const file of walk(path.join(out, "_next/static/chunks")).filter((name) => name.endsWith(".js"))) {
    const text = readFileSync(file, "utf8");
    const fixed = text.replace(rscHeader, (_match, before: string, after: string) => {
      rscHeaders++;
      return `${before}"x-snapshot-rsc"${after}`;
    });
    if (fixed !== text) writeFileSync(file, fixed);
  }
  if (rscHeaders !== 1) {
    throw new Error(`design/${id}: expected the RSC header constant once in the client runtime, found it ${rscHeaders} times`);
  }
  count("RSC request header", rscHeaders);

  // 7. Nothing may load from outside the snapshot: a root-relative link to
  //    /_next/ or a metadata route would silently pick up the live site's
  //    files instead. (Page links such as /resume.pdf are fine.)
  const rootRelative = new RegExp(
    String.raw`(?<![\w.-])/(?:_next/|(?:${imageNames.join("|")})(?=[?"'\\)\s]))`,
    "g",
  );
  const leaks: string[] = [];
  for (const file of walk(out).filter((name) => textFile.test(name))) {
    const text = readFileSync(file, "utf8");
    for (const match of text.matchAll(rootRelative)) {
      if (text.slice(match.index - basePath.length, match.index) === basePath) continue;
      leaks.push(`${path.relative(out, file)}: …${text.slice(match.index, match.index + 60)}`);
    }
  }
  if (leaks.length > 0) {
    throw new Error(`design/${id}: references outside the snapshot:\n  ${leaks.slice(0, 20).join("\n  ")}`);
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
