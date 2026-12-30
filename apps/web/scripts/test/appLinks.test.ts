// The web addresses the phone hands to the app (lib/appLinks.ts for iOS and the site, apps/mobile/app.config.ts
// for Android): both lists agree, every emailed link has a screen to land on, and a page the app has no
// screen for gets the one that points at the website. Also where an emailed link may lead once signed in.
//
//   node --import ./scripts/test/register.mjs --test scripts/test/appLinks.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { inAppPath } from "@bookmark/shared/appPaths";
import { APP_LINK_PATHS } from "@/lib/appLinks";

const root = join(process.cwd(), "..", "..");
const read = (f: string) => readFileSync(join(root, f), "utf8");
const screen = (path: string) => join(root, "apps/mobile/src/app", `${path}.tsx`);

// Every address our emails send a reader to that the phone may open in the app.
const EMAILED = [
  { path: "/verify-email", from: "apps/web/lib/emailVerification.ts" },
  { path: "/reset-password", from: "apps/web/app/api/auth/forgot-password/route.ts" },
  { path: "/open/signin", from: "apps/web/lib/mobileMagicLink.ts" },
];

test("an emailed link the phone hands to the app has a screen there, outside the signed-in part", () => {
  for (const { path, from } of EMAILED) {
    assert.ok(read(from).includes(`\${appUrl}${path}?`), `${from} no longer links to ${path}`);
    assert.ok(APP_LINK_PATHS.some((p) => p === path || (p.endsWith("/*") && path.startsWith(p.slice(0, -1)))), `${path} isn't handed to the app`);
    assert.ok(existsSync(screen(path)), `the app has no screen for ${path}`);
  }
});

test("a claimed page with no screen of its own gets the one that points at the website", () => {
  assert.ok(existsSync(screen("+not-found")));
});

test("Android claims the same places as iOS", () => {
  const list = /const LINK_PATHS = (\[[^\]]+\])/.exec(read("apps/mobile/app.config.ts"))?.[1];
  assert.ok(list, "LINK_PATHS has moved");
  const android: string[] = JSON.parse(list);
  // Android's are prefixes, so /circles/join/* is already inside /circles/*.
  const ios = APP_LINK_PATHS.map((p) => p.replace(/\*$/, "")).filter((p, _i, all) => !all.some((q) => q !== p && q.endsWith("/") && p.startsWith(q)));
  assert.deepEqual([...android].sort(), ios.sort());
});

test("after signing in, a link leads only to an invite or a shared page in the app", () => {
  for (const ok of ["/circles/join/ab12-CD", "/clubs/join/x1", "/circles/6b3448081426453cf2e1633d", "/lists/6b34", "/u/night_reader?from=card"]) assert.equal(inAppPath(ok), ok);
  for (const no of ["https://evil.example/circles/x", "//evil.example", "/\\evil.example", "/settings", "/circles/../settings", "/circles/a/b", "bookmark://circles/x", "", null, undefined, ["/u/a"]]) assert.equal(inAppPath(no), null, String(no));
});
