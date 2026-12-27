export interface MatchInfo {
  full: string;
  /** Start offset in the searched text. */
  index: number;
  end: number;
  /** Capture groups 1..n (undefined when a group did not participate). */
  groups: (string | undefined)[];
  /** Named groups, when the pattern defines any. */
  named?: Record<string, string | undefined>;
}

export interface FindResult {
  matches: MatchInfo[];
  truncated: boolean;
}

export type SnippetLanguage = "javascript" | "python" | "go" | "java" | "csharp";

export function validatePattern(
  pattern: string,
  flags: string
): { ok: true } | { ok: false; message: string } {
  try {
    new RegExp(pattern, flags);
    return { ok: true };
  } catch (err) {
    return { ok: false, message: err instanceof Error ? err.message : String(err) };
  }
}

function withGlobal(flags: string): string {
  return flags.includes("g") ? flags : flags + "g";
}

export function findMatches(
  pattern: string,
  flags: string,
  text: string,
  maxMatches = 1000
): FindResult {
  const re = new RegExp(pattern, withGlobal(flags));
  const matches: MatchInfo[] = [];
  let truncated = false;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    if (matches.length >= maxMatches) {
      truncated = true;
      break;
    }
    const named = m.groups ? { ...m.groups } : undefined;
    matches.push({
      full: m[0],
      index: m.index,
      end: m.index + m[0].length,
      groups: m.slice(1),
      named: named && Object.keys(named).length ? named : undefined,
    });
    if (m[0].length === 0) {
      re.lastIndex++;
    }
  }
  return { matches, truncated };
}

export function replaceAllText(
  text: string,
  pattern: string,
  flags: string,
  replacement: string
): { text: string; count: number } {
  const count = findMatches(pattern, flags, text, Number.MAX_SAFE_INTEGER).matches.length;
  const re = new RegExp(pattern, withGlobal(flags));
  return { text: text.replace(re, replacement), count };
}

export function formatMatches(pattern: string, flags: string, result: FindResult): string {
  const lines: string[] = [
    `Pattern: /${pattern}/${flags}`,
    `Matches: ${result.matches.length}${result.truncated ? "+" : ""}`,
    "",
  ];
  result.matches.forEach((match, i) => {
    lines.push(`#${i + 1} @${match.index}: ${JSON.stringify(match.full)}`);
    match.groups.forEach((g, gi) => {
      lines.push(`  $${gi + 1} = ${g === undefined ? "(no match)" : JSON.stringify(g)}`);
    });
    if (match.named) {
      for (const [name, value] of Object.entries(match.named)) {
        lines.push(`  <${name}> = ${value === undefined ? "(no match)" : JSON.stringify(value)}`);
      }
    }
  });
  return lines.join("\n") + "\n";
}

function escapeForLiteral(pattern: string): string {
  return pattern.replace(/(^|[^\\])\//g, "$1\\/");
}

export function buildSnippet(
  pattern: string,
  flags: string,
  language: SnippetLanguage
): string {
  switch (language) {
    case "javascript": {
      const lit = `/${escapeForLiteral(pattern)}/${flags}`;
      return [
        `const regex = ${lit};`,
        `const text = ""; // TODO: your text`,
        `const matches = [...text.matchAll(regex)];`,
        `console.log(matches.map((m) => m[0]));`,
        ``,
      ].join("\n");
    }
    case "python": {
      const flagMap: Record<string, string> = { i: "re.IGNORECASE", m: "re.MULTILINE", s: "re.DOTALL", x: "re.VERBOSE" };
      const flagExpr = [...new Set(flags.split(""))]
        .filter((f) => flagMap[f])
        .map((f) => flagMap[f])
        .join(" | ");
      const needsQuote = pattern.includes('"') || pattern.endsWith("\\");
      const pat = needsQuote ? JSON.stringify(pattern) : `r"${pattern}"`;
      const call = flagExpr
        ? `matches = re.findall(${pat}, text, flags=${flagExpr})`
        : `matches = re.findall(${pat}, text)`;
      return ["import re", "", `text = ""  # TODO: your text`, call, `print(matches)`, ""].join("\n");
    }
    case "go": {
      const inline = ["i", "m", "s"]
        .filter((f) => flags.includes(f))
        .map((f) => (f === "s" ? "s" : f))
        .join("");
      const pat = inline ? `(?${inline})${pattern}` : pattern;
      const literal = pat.includes("`") ? JSON.stringify(pat) : `\`${pat}\``;
      return [
        `package main`,
        ``,
        `import (`,
        `\t"fmt"`,
        `\t"regexp"`,
        `)`,
        ``,
        `func main() {`,
        `\tre := regexp.MustCompile(${literal})`,
        `\ttext := "" // TODO: your text`,
        `\tfmt.Println(re.FindAllString(text, -1))`,
        `}`,
        ``,
      ].join("\n");
    }
    case "java": {
      const flagMap: Record<string, string> = {
        i: "Pattern.CASE_INSENSITIVE",
        m: "Pattern.MULTILINE",
        s: "Pattern.DOTALL",
      };
      const flagExpr = [...new Set(flags.split(""))]
        .filter((f) => flagMap[f])
        .map((f) => flagMap[f])
        .join(" | ");
      const compile = flagExpr
        ? `Pattern.compile(${JSON.stringify(pattern)}, ${flagExpr})`
        : `Pattern.compile(${JSON.stringify(pattern)})`;
      return [
        `import java.util.regex.Pattern;`,
        ``,
        `String text = ""; // TODO: your text`,
        `var pattern = ${compile};`,
        `pattern.matcher(text).results().forEach(m -> System.out.println(m.group()));`,
        ``,
      ].join("\n");
    }
    case "csharp": {
      const flagMap: Record<string, string> = {
        i: "RegexOptions.IgnoreCase",
        m: "RegexOptions.Multiline",
        s: "RegexOptions.Singleline",
      };
      const flagExpr = [...new Set(flags.split(""))]
        .filter((f) => flagMap[f])
        .map((f) => flagMap[f])
        .join(" | ");
      const make = flagExpr
        ? `new Regex(${JSON.stringify(pattern)}, ${flagExpr})`
        : `new Regex(${JSON.stringify(pattern)})`;
      return [
        `using System.Text.RegularExpressions;`,
        ``,
        `var regex = ${make};`,
        `var text = ""; // TODO: your text`,
        `foreach (Match m in regex.Matches(text)) Console.WriteLine(m.Value);`,
        ``,
      ].join("\n");
    }
  }
}
