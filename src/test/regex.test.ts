import { strict as assert } from "node:assert";
import { test } from "node:test";
import {
  buildSnippet,
  findMatches,
  replaceAllText,
  validatePattern,
} from "../regex";

test("finds matches with capture groups and offsets", () => {
  const { matches } = findMatches("(\\d+)-(\\d+)", "g", "a 12-34 b 5-6");
  assert.equal(matches.length, 2);
  assert.deepEqual(matches[0].groups, ["12", "34"]);
  assert.equal(matches[0].index, 2);
  assert.equal(matches[0].end, 7);
  assert.equal(matches[1].full, "5-6");
});

test("handles zero-length matches without looping forever", () => {
  const { matches } = findMatches("x*", "g", "ab");
  assert.equal(matches.length, 3);
  assert.ok(matches.every((m) => m.full === ""));
});

test("truncates after maxMatches", () => {
  const { matches, truncated } = findMatches("\\d", "g", "12345", 2);
  assert.equal(matches.length, 2);
  assert.equal(truncated, true);
});

test("validates patterns and flags", () => {
  assert.deepEqual(validatePattern("(unclosed", "g").ok, false);
  assert.equal(validatePattern("ok", "gq").ok, false);
  assert.equal(validatePattern("ok", "gi").ok, true);
});

test("replaceAll supports $1 backreferences", () => {
  const { text, count } = replaceAllText("a12 b34", "(\\d+)", "g", "[$1]");
  assert.equal(text, "a[12] b[34]");
  assert.equal(count, 2);
});

test("snippets embed pattern and flags per language", () => {
  const js = buildSnippet("\\d+", "gi", "javascript");
  assert.match(js, /\/\\d\+\/gi/);
  const py = buildSnippet("\\d+", "im", "python");
  assert.match(py, /r"\\d\+"/);
  assert.match(py, /re\.IGNORECASE/);
  assert.match(py, /re\.MULTILINE/);
  const go = buildSnippet("\\d+", "i", "go");
  assert.match(go, /\(\?i\)\\d\+/);
  const java = buildSnippet("\\d+", "m", "java");
  assert.match(java, /Pattern\.MULTILINE/);
  const cs = buildSnippet("\\d+", "s", "csharp");
  assert.match(cs, /RegexOptions\.Singleline/);
});

test("named groups are reported", () => {
  const { matches } = findMatches("(?<y>\\d{4})-(?<m>\\d{2})", "g", "2026-12");
  assert.deepEqual(matches[0].named, { y: "2026", m: "12" });
});
