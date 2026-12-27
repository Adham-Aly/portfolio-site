import "server-only";
import katex from "katex";
import "katex/dist/katex.min.css";

/**
 * Typesets TeX on the server, so pages ship finished markup (with MathML
 * alongside for screen readers) and no maths library reaches the browser.
 *
 * `\htmlClass{name}{…}` is allowed so a figure can colour one term of a
 * formula from the stylesheet; see `.term-a` and `.term-b` in globals.css.
 */
export function texToHtml(tex: string, display = false): string {
  return katex.renderToString(tex, {
    displayMode: display,
    throwOnError: true,
    output: "htmlAndMathml",
    trust: (context) => context.command === "\\htmlClass",
    strict: (code: string) => (code === "htmlExtension" ? "ignore" : "error"),
  });
}

/**
 * Keeps whatever follows an inline formula on the same line as its last
 * piece, so a comma or an "'s" can't be left to start the next line alone.
 *
 * Browsers will always break after an inline block (KaTeX's unit of layout)
 * unless it sits in a no-wrap run, so the formula's last unit is wrapped in
 * one (`.math-tail`) that ends with a word joiner: from there on it is plain
 * text, where the joiner forbids a break but a following space still allows
 * one. Earlier units stay free to wrap, so long inline formulas still do.
 */
function glueTail(html: string): string {
  const unit = '<span class="katex-base">';
  const end = "</span></span>"; // closes .katex-html, then .katex
  const start = html.lastIndexOf(unit);
  if (start === -1 || !html.endsWith(end)) {
    throw new Error("KaTeX's inline markup changed; update glueTail in math.tsx");
  }
  return `${html.slice(0, start)}<span class="math-tail">${html.slice(start, -end.length)}\u2060</span>${end}`;
}

/** Which of a formula's two layouts shows: [the wide one, the narrow one]. */
const NARROW_UNTIL = {
  phone: ["max-sm:hidden", "sm:hidden"],
  margin: ["max-lg:hidden", "lg:hidden"],
  "wide-margin": ["max-xl:hidden", "xl:hidden"],
} as const;

/**
 * A formula, inline by default or displayed on its own line.
 *
 * A displayed formula too wide for a narrow column can carry a second layout
 * of the same formula, broken over several lines, in `narrow`: it replaces
 * the first one on phones, or with `narrowUntil="margin"` on every screen too
 * small for the margin column that a wide formula would otherwise run into.
 * A formula that runs far into the margin waits for a wide one
 * (`narrowUntil="wide-margin"`), so it never reaches the edge of the screen.
 */
export function Tex({
  tex,
  display = false,
  narrow,
  narrowUntil = "phone",
}: {
  tex: string;
  display?: boolean;
  narrow?: string;
  narrowUntil?: keyof typeof NARROW_UNTIL;
}) {
  if (!display) return <span dangerouslySetInnerHTML={{ __html: glueTail(texToHtml(tex)) }} />;
  const html = { __html: texToHtml(tex, true) };
  if (!narrow) return <div className="math-block" dangerouslySetInnerHTML={html} />;

  const [wide, small] = NARROW_UNTIL[narrowUntil];
  return (
    <>
      <div className={`math-block ${wide}`} dangerouslySetInnerHTML={html} />
      <div
        className={`math-block ${small}`}
        dangerouslySetInnerHTML={{ __html: texToHtml(narrow, true) }}
      />
    </>
  );
}

// Tagged templates keep TeX readable inside JSX: backslashes arrive raw, so
// {m`\bar{x}`} needs no escaping. Interpolation isn't supported on purpose.

/** Inline maths: {m`\bar{x}`}. */
export function m(source: TemplateStringsArray) {
  return <Tex tex={source.raw.join("")} />;
}

/** A displayed equation on its own line: {dm`\bar{x} = 1`}. */
export function dm(source: TemplateStringsArray) {
  return <Tex tex={source.raw.join("")} display />;
}
