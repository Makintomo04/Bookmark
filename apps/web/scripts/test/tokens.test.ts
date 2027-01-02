// The tokens in packages/shared/src/tokens.ts (what the mobile app styles with) match app/globals.css (what the web
// styles with): the colours and shadows in both themes, and the four type steps that have a class of their own.
//
//   node --import ./scripts/test/register.mjs --test scripts/test/tokens.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { brand, dark, hex, light, onGrid, onLayer, shadows, typeScale, type ShadowTokens, type ThemeTokens, type TypeStep } from "@bookmark/shared/tokens";

const css = readFileSync(new URL("../../app/globals.css", import.meta.url), "utf8");

function variables(selector: string): Record<string, string> {
  const start = css.indexOf(`${selector} {`);
  assert.ok(start >= 0, `${selector} block not found in globals.css`);
  const block = css.slice(start, css.indexOf("}", start));
  const out: Record<string, string> = {};
  for (const [, name, value] of Array.from(block.matchAll(/--([a-z-]+):\s*([^;]+);/g))) out[name] = value.trim();
  delete out.radius;
  // The neutral scale (Tailwind's grey ramp) is web-only; the mobile app styles with the tokens.
  for (const name of Object.keys(out)) if (name.startsWith("neutral-")) delete out[name];
  return out;
}

const isShadow = (name: string) => name.startsWith("shadow-");
const only = (all: Record<string, string>, keep: (name: string) => boolean) => Object.fromEntries(Object.entries(all).filter(([name]) => keep(name)));
const shadowVariables = (all: ShadowTokens) => Object.fromEntries(Object.entries(all).map(([name, value]) => [`shadow-${name}`, value]));

test("light tokens match :root in globals.css", () => {
  assert.deepEqual({ ...light }, only(variables(":root"), (name) => !isShadow(name)));
  assert.deepEqual(shadowVariables(shadows.light), only(variables(":root"), isShadow));
});

test("dark tokens match .dark in globals.css", () => {
  assert.deepEqual({ ...dark }, only(variables(".dark"), (name) => !isShadow(name)));
  assert.deepEqual(shadowVariables(shadows.dark), only(variables(".dark"), isShadow));
});

test("each layer's own greys match .raised and .floating in globals.css", () => {
  const nothing = (all: Record<string, string>) => only(all, (name) => name !== "layer");
  assert.deepEqual({ ...onLayer.light.card }, nothing(variables(".raised, .raised-link")));
  assert.deepEqual({ ...onLayer.light.float }, nothing(variables("  .floating")));
  assert.deepEqual({ ...onLayer.dark.card }, variables(".dark .raised, .dark .raised-link"));
  assert.deepEqual({ ...onLayer.dark.float }, variables(".dark .floating"));
});

test("hex converts the HSL tokens the mobile app styles with", () => {
  // --primary is the brand fill, which the design system also gives as hex.
  assert.equal(hex(light.primary), brand.fill.toLowerCase());
  assert.equal(hex("0 0% 100%"), "#ffffff");
  assert.equal(hex(dark.background), "#141a22");
});

test("the type classes in globals.css are the shared type steps", () => {
  const classes: Record<string, TypeStep> = {
    "display-hero": typeScale.hero,
    "page-title": typeScale.title,
    "section-title": typeScale.section,
    lead: typeScale.lead,
  };
  for (const [name, step] of Object.entries(classes)) {
    const start = css.indexOf(`.${name} {`);
    assert.ok(start >= 0, `.${name} not found in globals.css`);
    const rule = css.slice(start, css.indexOf("}", start));
    const px = (utility: string) => {
      const found = rule.match(new RegExp(`(?<![\\w:-])${utility}-\\[([\\d.]+)rem\\]`));
      return found ? parseFloat(found[1]) * 16 : undefined;
    };
    assert.deepEqual({ size: px("text"), line: px("leading") }, { size: step.size, line: step.line }, `.${name} on a phone`);
    assert.deepEqual({ size: px("sm:text"), line: px("sm:leading") }, { size: step.wide?.size, line: step.wide?.line }, `.${name} from 640px up`);
    assert.ok(rule.includes(`tracking-[${step.tracking}em]`), `.${name} letter spacing`);
  }
});

test("every line height keeps to the grid", () => {
  for (const [name, step] of Object.entries(typeScale) as [string, TypeStep][]) {
    for (const line of [step.line, step.wide?.line]) if (line) assert.equal(line % 4, 0, `${name}: ${line}`);
  }
  assert.deepEqual([0, 4, 8, 12, 16, 24, -8, 40].filter((n) => !onGrid(n)), []);
  assert.deepEqual([2, 6, 10, 14, 20, 28].filter(onGrid), []);
});

// Red, green and blue from 0 to 255, for an HSL token.
const rgb = (channels: string) => [1, 3, 5].map((i) => parseInt(hex(channels).slice(i, i + 2), 16));

// WCAG contrast between two HSL tokens, or colours already worked out as red, green and blue.
function contrast(a: string | number[], b: string | number[]) {
  const luminance = (colour: string | number[]) => {
    const [r, g, b] = (typeof colour === "string" ? rgb(colour) : colour).map((value) => {
      const c = value / 255;
      return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (high + 0.05) / (low + 0.05);
}

test("text and links can be read on every layer", () => {
  for (const [theme, tokens] of Object.entries({ light, dark }) as [string, ThemeTokens][]) {
    for (const layer of ["well", "background", "card", "float"] as const) {
      for (const text of ["foreground", "muted-foreground", "brand-text"] as const) {
        const ratio = contrast(tokens[text], tokens[layer]);
        assert.ok(ratio >= 4.5, `${theme}: ${text} on ${layer} is ${ratio.toFixed(2)} to 1`);
      }
    }
  }
});

test("on every layer, text can be read on its quiet fill, a field's edge can be seen, and a hover shows", () => {
  for (const [theme, page] of Object.entries({ light, dark }) as ["light" | "dark", ThemeTokens][]) {
    for (const layer of ["background", "card", "float"] as const) {
      const tokens: ThemeTokens = { ...page, ...(layer === "background" ? {} : onLayer[theme][layer]) };
      const at = (name: keyof ThemeTokens, on: string) => contrast(tokens[name], on);
      const under = page[layer];
      const said = (what: string, ratio: number) => `${theme}, ${layer}: ${what} is ${ratio.toFixed(2)} to 1`;
      // An error is read on the layer itself, and Delete in a menu on the fill it gets under the pointer.
      for (const text of ["foreground", "muted-foreground", "danger"] as const) assert.ok(at(text, tokens.muted) >= 4.5, said(`${text} on muted`, at(text, tokens.muted)));
      assert.ok(at("danger", under) >= 4.5, said("an error", at("danger", under)));
      assert.ok(at("input", under) >= 3, said("a field's edge", at("input", under)));
      for (const grey of ["muted", "border"] as const) assert.ok(at(grey, under) >= 1.07, said(grey, at(grey, under)));
    }
  }
});

test("a dialog can be read over any page that shows through it", () => {
  for (const [theme, page, scrim, hardest] of [["light", light, ".scrim", 0], ["dark", dark, ".dark .scrim", 255]] as ["light" | "dark", ThemeTokens, string, number][]) {
    // The rules as written: how far the page is dimmed, and how solid the dialog is.
    const start = css.indexOf(`  ${scrim} {`);
    const dim = Number(css.slice(start, css.indexOf("}", start)).match(/\n\s*backdrop-filter:.*brightness\(([\d.]+)\)/)?.[1]);
    const rule = css.slice(css.indexOf(`  ${scrim} > .floating {`));
    const solid = Number(rule.slice(0, rule.indexOf("}")).match(/--float\) \/ ([\d.]+)\)/)?.[1]);
    assert.ok(dim > 0 && solid > 0, `${scrim}: the dimming and the dialog's fill weren't found in globals.css`);

    // The hardest page for each theme's text: all black in light, all white in dark.
    const tokens = { ...page, ...onLayer[theme].float, ...variables(`  ${scrim} > .floating`) } as ThemeTokens;
    const under = rgb(tokens.float).map((value) => value * solid + hardest * dim * (1 - solid));
    for (const text of ["foreground", "muted-foreground", "brand-text", "danger"] as const) {
      const ratio = contrast(tokens[text], under);
      assert.ok(ratio >= 4.5, `${theme}: ${text} in a dialog is ${ratio.toFixed(2)} to 1`);
    }
    const edge = contrast(tokens.input, under);
    assert.ok(edge >= 3, `${theme}: a field's edge in a dialog is ${edge.toFixed(2)} to 1`);
  }
});

test("in the dark, a dialog is the colour of the page's cards and a card in it stands out", () => {
  const dialog = variables("  .dark .scrim > .floating");
  assert.equal(dialog.float, dark.card);
  assert.equal(dialog.well, dark.well);
  assert.equal(dialog.card, dark["card-up"]);
  const { secondary, muted, accent, border } = dialog;
  assert.deepEqual({ secondary, muted, accent, border }, onLayer.dark.card);

  const inner = variables("  .dark .scrim > .floating .raised, .dark .scrim > .floating .raised-link");
  for (const grey of ["muted", "border"]) assert.ok(contrast(inner[grey], dialog.card) >= 1.07, `${grey} on a card in a dialog`);
});
