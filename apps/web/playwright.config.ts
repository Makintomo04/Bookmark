import { defineConfig, devices } from "@playwright/test"
import path from "node:path"

// End-to-end smoke tests (e2e/README.md). `pnpm test:e2e` builds the site and serves it with `next start`
// on the bookmark-test database through scripts/with-test-db.mjs, with mail captured to e2e/.outbox and
// the paid services switched off, then runs every flow at phone width and on desktop.
const PORT = Number(process.env.E2E_PORT) || 3040
const OUTBOX_DIR = path.join(__dirname, "e2e", ".outbox")

// Blank keys make the app take its own "not configured" paths: no Stripe checkout, no AI calls, no
// Hardcover lookups, no uploads, no social sign-in. They're blank for the build as well as the server, so
// nothing is baked in, and without the Sentry token the build uploads nothing.
const STUBBED = [
  "STRIPE_SECRET_KEY",
  "STRIPE_RESTRICTED_KEY",
  "STRIPE_WEBHOOK_SECRET",
  "ANTHROPIC_API_KEY",
  "ANTHROPIC_WORKSPACE_ID",
  "HARDCOVER_API_TOKEN",
  "UPLOADTHING_SECRET",
  "UPLOADTHING_ID",
  "GOOGLE_CLIENT_ID",
  "GOOGLE_CLIENT_SECRET",
  "GITHUB_ID",
  "GITHUB_SECRET",
  "NEXT_PUBLIC_SENTRY_DSN",
  "SENTRY_DSN",
  "SENTRY_AUTH_TOKEN",
]

export default defineConfig({
  testDir: "./e2e",
  // Connects the server to its database and waits for it to load every route, before the first test.
  globalSetup: "./e2e/global-setup.ts",
  // Each flow signs up its own readers, so flows can run side by side.
  fullyParallel: true,
  workers: process.env.CI ? 2 : 3,
  timeout: 180_000,
  expect: { timeout: 20_000 },
  // None, on CI either: every route is compiled before the first test, so a test that fails once has found
  // something. Its trace and screenshot are kept.
  retries: 0,
  forbidOnly: !!process.env.CI,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    navigationTimeout: 60_000,
  },
  projects: [
    { name: "mobile", use: { ...devices["Desktop Chrome"], viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true } },
    { name: "desktop", use: { ...devices["Desktop Chrome"], viewport: { width: 1280, height: 800 } } },
  ],
  webServer: {
    // A production build, not `next dev`, which compiles each route the first time a test asks for it. One
    // command for both halves, so they share the settings below and the port with-test-db.mjs reads from -p.
    // E2E_SKIP_BUILD serves the last build again, for when only the tests have changed.
    command: `node scripts/with-test-db.mjs pnpm ${process.env.E2E_SKIP_BUILD ? "exec next start" : "serve:e2e"} -p ${PORT}`,
    url: `http://localhost:${PORT}`,
    // A server left running would be serving an older build.
    reuseExistingServer: false,
    // Room for a first build with no cache on a busy PC. Tests can't start before it's done.
    timeout: 1_200_000,
    stdout: "pipe",
    env: {
      MAIL_OUTBOX_DIR: OUTBOX_DIR,
      // Its own folder, so a build never lands on top of a running `dev:test`.
      NEXT_DIST_DIR: ".next-e2e",
      // `pnpm typecheck` and `pnpm lint` cover these (CI's `check` job), so the build does neither.
      SKIP_TYPE_CHECK: "1",
      WITH_TEST_DB_BLANK: STUBBED.join(","),
      // middleware.ts reads the non-secure session cookie on http://localhost.
      DEV: "1",
      NEXT_TELEMETRY_DISABLED: "1",
      // Node reads files, compresses pages and signs cookies on four background threads. When slow jobs hold all four,
      // as reads from a busy disk can, pages go out without their contents and the browser waits until the test gives up.
      UV_THREADPOOL_SIZE: "32",
    },
  },
})
