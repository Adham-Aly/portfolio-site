import "server-only";
import type { ReactNode } from "react";
import cpp from "@shikijs/langs/cpp";
import { createHighlighterCoreSync, type ThemeRegistration } from "shiki/core";
import { createJavaScriptRegexEngine } from "shiki/engine/javascript";

/**
 * Highlights source code on the server, so pages ship finished markup and no
 * highlighter reaches the browser (the same arrangement as the maths in
 * math.tsx).
 *
 * Shiki reads the code with the same grammar an editor would, but the colours
 * are the site's, not a theme's: the theme below only sorts the tokens into a
 * few kinds, each named by a placeholder colour, and every kind becomes a
 * class (`.tok-*` in globals.css).
 */

const KINDS = {
  "#000001": "tok-comment",
  "#000002": "tok-keyword",
  "#000003": "tok-literal",
  "#000004": "tok-function",
} as const;

type Kind = keyof typeof KINDS;

const kind = (color: Kind, scope: string[]) => ({ scope, settings: { foreground: color } });
const plain = (scope: string[]) => ({ scope, settings: { foreground: "#000000" } });

const THEME: ThemeRegistration = {
  name: "site",
  type: "light",
  colors: { "editor.foreground": "#000000", "editor.background": "#ffffff" },
  tokenColors: [
    kind("#000001", ["comment", "punctuation.definition.comment"]),
    kind("#000002", [
      "keyword.control",
      "keyword.other",
      "keyword.operator.new",
      "keyword.operator.delete",
      "keyword.operator.sizeof",
      "keyword.operator.cast",
      "storage.type",
      "storage.modifier",
      "punctuation.definition.directive",
    ]),
    // Not the & of a reference or the * of a pointer, which are storage
    // modifiers to the grammar but read as punctuation.
    plain(["storage.modifier.reference", "storage.modifier.pointer"]),
    kind("#000003", [
      "string",
      "punctuation.definition.string",
      "constant.character",
      "constant.numeric",
      "constant.language",
    ]),
    kind("#000004", ["entity.name.function"]),
  ],
};

const highlighter = createHighlighterCoreSync({
  themes: [THEME],
  langs: [cpp],
  engine: createJavaScriptRegexEngine(),
});

/**
 * Takes away the indentation every line shares, and blank lines at either
 * end, so an excerpt from inside a function sits at the left margin.
 */
export function dedent(source: string): string {
  const lines = source.replace(/^\s*\n|\n\s*$/g, "").split("\n");
  const indent = Math.min(
    ...lines.filter((line) => line.trim()).map((line) => line.match(/^ */)![0].length),
  );
  return lines.map((line) => line.slice(indent)).join("\n");
}

export type Lang = "cpp" | "text";

/** Each line of the code, highlighted, ready to be laid out. */
export function highlightLines(source: string, lang: Lang = "cpp"): ReactNode[] {
  const code = dedent(source);
  if (lang === "text") return code.split("\n");
  const { tokens } = highlighter.codeToTokens(code, { lang, theme: "site" });
  return tokens.map((line) =>
    line.map((token, i) => {
      const name = KINDS[token.color?.toLowerCase() as Kind];
      return name ? (
        <span key={i} className={name}>
          {token.content}
        </span>
      ) : (
        token.content
      );
    }),
  );
}

/** A listing, set in the column, that scrolls sideways if a line is long. */
export function Code({ code, lang = "cpp" }: { code: string; lang?: Lang }) {
  const lines = highlightLines(code, lang);
  return (
    <pre className="code">
      <code>
        {lines.map((line, i) => (
          <span key={i} className="code-line">
            {line}
            {"\n"}
          </span>
        ))}
      </code>
    </pre>
  );
}

/** A command typed at a terminal, and what it printed. */
export function Terminal({ command, output }: { command: string; output: string }) {
  return (
    <pre className="code terminal">
      <code>
        <span className="code-line">
          <span className="terminal-prompt" aria-hidden="true">
            ${" "}
          </span>
          {command}
          {"\n"}
        </span>
        <span className="terminal-output">{output.replace(/^\n+|\s+$/g, "")}</span>
      </code>
    </pre>
  );
}
