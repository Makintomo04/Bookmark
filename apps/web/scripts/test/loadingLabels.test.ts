// Loading shapes say what's loading in hidden text (<span className="sr-only">), never in an aria-label on a plain
// div, span or p: ARIA doesn't allow one there, so screen readers may skip it and axe calls it serious. The browser
// tests only notice when a page is slow enough to be caught loading, so this reads the source instead.
//
//   node --import ./scripts/test/register.mjs --test scripts/test/loadingLabels.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import ts from "typescript";

const app = new URL("../../app/", import.meta.url);
const PLAIN = new Set(["div", "span", "p"]);

// The lines where a plain element with no role is given a label while it's busy, or one that says it's loading.
export function labelledLoading(source: string): number[] {
  const file = ts.createSourceFile("x.tsx", source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const lines: number[] = [];
  const visit = (node: ts.Node) => {
    if ((ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) && PLAIN.has(node.tagName.getText())) {
      const attributes = new Map(node.attributes.properties.filter(ts.isJsxAttribute).map((a) => [a.name.getText(), a.initializer?.getText() ?? ""]));
      const label = attributes.get("aria-label") ?? attributes.get("aria-labelledby");
      if (label !== undefined && !attributes.has("role") && (attributes.has("aria-busy") || /\b(loading|checking)\b/i.test(label))) {
        lines.push(file.getLineAndCharacterOfPosition(node.getStart()).line + 1);
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(file);
  return lines;
}

test("finds a loading label on a plain element, and only there", () => {
  assert.deepEqual(labelledLoading(`<div aria-label="Loading your shelf" />`), [1]);
  assert.deepEqual(labelledLoading("<div>\n  <span\n    onClick={() => go()}\n    aria-busy=\"true\"\n    aria-label={label}\n  />\n</div>"), [2]);
  assert.deepEqual(labelledLoading(`<div aria-label={"Loading " + name}>…</div>`), [1]);
  for (const fine of [
    `<div><span className="sr-only">Loading your shelf…</span></div>`,
    `<div role="group" aria-busy="true" aria-label="Loading your shelf" />`,
    `<section aria-busy="true" aria-label="Loading" />`,
    `<Loader2 aria-label="Loading" />`,
    `<div aria-busy="true" />`,
  ]) assert.deepEqual(labelledLoading(fine), [], fine);
});

test("no loading shape puts its label on a plain element", () => {
  const files = (readdirSync(app, { recursive: true }) as string[]).filter((name) => name.endsWith(".tsx"));
  assert.ok(files.length > 100, "found too few files to check");
  const found = files.flatMap((name) => labelledLoading(readFileSync(new URL(name.replaceAll("\\", "/").split("/").map(encodeURIComponent).join("/"), app), "utf8")).map((line) => `${name}:${line}`));
  assert.deepEqual(found, [], "say what's loading in hidden text (sr-only) instead");
});
