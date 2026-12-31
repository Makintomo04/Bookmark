// No file gains a text size that isn't one of the seven type steps, or a gap that isn't on the 8-point grid (typeScale
// and onGrid in packages/shared/src/tokens.ts). What was there before the scale is counted per file in
// fixtures/off-scale.json: a file may go down from its count, never up, and a file that isn't listed starts at none.
//
//   node --import ./scripts/test/register.mjs --test scripts/test/designScale.test.ts
//
// After clearing some up, lower the counts by running that with UPDATE_OFF_SCALE=1 set.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { onGrid, typeScale, type TypeStep } from "@bookmark/shared/tokens";

type Count = { type: number; space: number };
type Found = { type: string[]; space: string[] };

const root = new URL("../../../../", import.meta.url);
const fixture = new URL("./fixtures/off-scale.json", import.meta.url);

// Staged pieces drawn to their own size, and pages readers never see.
const SKIP = [/\/wrapped\//, /\/landing\//, /\/staff\//, /\/dev\//, /\/api\//, /(opengraph|twitter)-image/, /\/components\/(share|social)\//];

const steps = Object.values(typeScale) as TypeStep[];
const sizes = new Set(steps.flatMap((step) => [step.size, step.wide?.size]));
const TAILWIND: Record<string, number> = { xs: 12, sm: 14, base: 16, lg: 18, xl: 20, "2xl": 24, "3xl": 30, "4xl": 36, "5xl": 48, "6xl": 60, "7xl": 72, "8xl": 96, "9xl": 128 };

const TEXT = /(?<![\w-])text-(xs|sm|base|lg|[2-9]?xl|\[[\d.]+(?:px|rem)\])(?![\w-])/g;
const GAP = /(?<![\w-])-?(?:[pm][xytblrse]?|gap(?:-[xy])?|space-[xy])-([\d.]+|\[[\d.]+(?:px|rem)\])(?![\w-])/g;
const APP_TEXT = /\bfontSize: ?([\d.]+)/g;
const APP_GAP = /\b(?:padding|margin|gap|rowGap|columnGap)(?:Top|Bottom|Left|Right|Start|End|Horizontal|Vertical)?: ?-?([\d.]+)/g;

const arbitrary = (value: string) => parseFloat(value.slice(1)) * (value.includes("rem") ? 16 : 1);
const matches = (source: string, pattern: RegExp) => Array.from(source.matchAll(pattern));

export function offScale(source: string, app: "web" | "mobile"): Found {
  if (app === "mobile") {
    return {
      type: matches(source, APP_TEXT).filter((m) => !sizes.has(parseFloat(m[1]))).map((m) => m[0]),
      space: matches(source, APP_GAP).filter((m) => !onGrid(parseFloat(m[1]))).map((m) => m[0]),
    };
  }
  return {
    type: matches(source, TEXT).filter((m) => !sizes.has(TAILWIND[m[1]] ?? arbitrary(m[1]))).map((m) => m[0]),
    space: matches(source, GAP).filter((m) => !onGrid(m[1].startsWith("[") ? arbitrary(m[1]) : parseFloat(m[1]) * 4)).map((m) => m[0]),
  };
}

function scan(): Record<string, Found> {
  const out: Record<string, Found> = {};
  for (const [app, folder] of [["web", "apps/web/app/"], ["mobile", "apps/mobile/src/"]] as const) {
    for (const name of readdirSync(new URL(folder, root), { recursive: true }) as string[]) {
      const path = folder + name.replaceAll("\\", "/");
      if (!path.endsWith(".tsx") || SKIP.some((skip) => skip.test(path))) continue;
      const found = offScale(readFileSync(new URL(path, root), "utf8"), app);
      if (found.type.length || found.space.length) out[path] = found;
    }
  }
  return out;
}

test("finds the sizes and gaps that are off the scale, and only those", () => {
  assert.deepEqual(offScale(`"text-lg text-sm sm:text-[15px] text-[2rem] text-muted-foreground"`, "web").type, ["text-lg", "text-[15px]"]);
  assert.deepEqual(offScale(`"p-4 gap-1.5 -mx-6 sm:mt-5 py-3 mt-[10px] space-y-1 max-w-5 p-auto"`, "web").space, ["gap-1.5", "mt-5", "mt-[10px]"]);
  const app = offScale("{ fontSize: 17, lineHeight: 22, padding: 16, gap: 10, marginTop: -6, paddingHorizontal: 12 }", "mobile");
  assert.deepEqual(app, { type: ["fontSize: 17"], space: ["gap: 10", "marginTop: -6"] });
});

test("no file gains a text size or a gap that's off the scale", () => {
  const now = scan();
  assert.ok(Object.keys(now).some((path) => path.startsWith("apps/mobile/")), "found no app files to check");
  if (process.env.UPDATE_OFF_SCALE) {
    const lines = Object.keys(now).sort().map((path) => `  ${JSON.stringify(path)}: ${JSON.stringify({ type: now[path].type.length, space: now[path].space.length })}`);
    writeFileSync(fixture, `{\n${lines.join(",\n")}\n}\n`);
  }
  const before: Record<string, Count> = JSON.parse(readFileSync(fixture, "utf8"));
  const gained: string[] = [];
  for (const [path, found] of Object.entries(now)) {
    for (const kind of ["type", "space"] as const) {
      const allowed = before[path]?.[kind] ?? 0;
      if (found[kind].length > allowed) gained.push(`${path}: ${found[kind].length} off-scale ${kind}, was ${allowed} (${found[kind].join(", ")})`);
    }
  }
  assert.deepEqual(gained, [], `Text is ${Array.from(sizes).filter(Boolean).join(", ")}px. Gaps are multiples of 8, with 4 and 12 inside controls.`);
});
