# End-to-end smoke tests

Playwright flows covering what has to keep working at launch (BOO-57, plan in `docs/plans/BOO-57.md`):

- `signup-circle.spec.ts`: landing, register, onboarding, add a book, start a reading circle, copy the invite. It also runs the axe checks on the landing, circle, shelf and settings pages.
- `circle-unlock.spec.ts`: a second reader joins through the invite and posts at 50%. The host sees the comment locked, logs their progress and sees it unlocked.
- `import.spec.ts`: a Goodreads CSV lands on the right shelves.

Each flow runs at 375px (`mobile`) and at 1280px (`desktop`).

```bash
pnpm --filter @bookmark/web test:e2e
```

This builds the site (`next build`), serves it with `next start` on port 3040 and runs the tests against it. Both halves use the `bookmark-test` database through `scripts/with-test-db.mjs`, so locally it needs `apps/web/.env.local`.

- To run one flow, add its name: `test:e2e circle-unlock --project=desktop`.
- The build is the slow part: about 9 minutes the first time on a busy PC. If you've only changed the tests, set `E2E_SKIP_BUILD=1` to serve the last build again. Leave it off after changing the site, or you'll be testing the old version.
- The port has to be free, because a server left running could be serving an older build. You can pick another with `E2E_PORT`.
- The build goes in `.next-e2e`, so the tests can run while `dev` or `dev:test` is up in the same checkout.

## Why a production build

`next dev` compiles each page and API route the first time something asks for it, and drops idle ones. With several flows running at once, that took some first requests past the tests' 20-second limit, so tests failed and then passed on a retry. A production build has compiled everything before the first test starts.

`next start` has slow moments of its own, and on a busy PC each can use up most of a test's 20 seconds:

- **Connecting to the database** happens on the first query (up to 19 seconds). `global-setup.ts` makes that query before the tests begin.
- **Loading every route from disk** happens just after its first answer, and it can't answer anything else until that's done (15 seconds or more). `global-setup.ts` then holds the tests back until the server has answered promptly for 5 seconds.
- **Slow file reads** can take up all four of Node's background threads, which also compress pages and sign cookies. Pages then arrive without their contents. `UV_THREADPOOL_SIZE` in `playwright.config.ts` gives the server 32.

There are no retries, on CI or locally. A test that fails once has found something: open its trace in `test-results/` (on GitHub, the `playwright-report` artifact).

When a check depends on something that loads, wait for that thing by name before checking it. The accessibility check on the shelf used to run on whichever came first, the shelf or its loading shape, so it failed at random. For the same reason, `expectAccessible` waits for entrance animations to finish, because text that's half faded in fails the contrast check.

## What's stubbed

- **Email**: `MAIL_OUTBOX_DIR` makes `lib/mailer.ts` write each message to `e2e/.outbox/*.json` instead of sending it. The tests open the confirmation link from that folder. A production build uses it only when `NEXTAUTH_URL` is `http://localhost`, as it is here, so the live site ignores the setting.
- **Stripe, Anthropic, Hardcover, UploadThing, Google/GitHub sign-in, Sentry**: these keys are blanked through `WITH_TEST_DB_BLANK` (`playwright.config.ts`), for the build as well as the server. The app treats them as not configured.
- **Sign-in cookies**: `DEV=1` tells `middleware.ts` to read the plain session cookie, which is the one NextAuth sets on `http://localhost`.
- **Book covers**: `readerContext` answers every cover with a plain grey picture. Open Library can take 15 seconds to send one or not answer at all, and a browser opens only six connections to a site. So the 50 or so covers on the landing page could hold up its own scripts, and the pages after it. Nothing here checks that a cover loads.
- **Rate limits**: each browser context sends its own `x-forwarded-for`, so runs don't use up each other's limits.

Every reader is new: a random `@bookmark.test` address and password, signed up through the UI. Nothing is seeded and nothing is deleted. The server still asks Open Library to match the books in the import. Rows it can't match are imported as typed.

## Screenshots for pull requests

`scripts/pr-screenshots.mjs` takes demo screenshots of a branch's work for its PR description. It signs in to a local test-DB dev server as a seeded reader (`circlehost` by default, from `scripts/seed-test-readers.ts`), shoots each page at 1280px and 375px in dark mode, and saves the PNGs to `e2e/.screenshots/<branch>/`, which git ignores.

```bash
node scripts/with-test-db.mjs node scripts/seed-test-readers.ts
node scripts/pr-screenshots.mjs --base http://localhost:3030 shelf=/u/circlehost circles=/circles
```

Look at the images, then run the same command with `--publish`. It commits them to the `pr-screenshots` branch on origin (an orphan branch that only holds images, one folder per feature branch) and prints a Markdown "Screenshots" section to paste into the PR. The links point at that commit, so a later run never changes an older PR's pictures.

For a dialog or a filled-in form, pass `--spec shots.mjs` instead of `name=/path` pairs. Its default export is a list of `{ name, path, caption?, sizes?, fullPage?, action? }`, and `action(page)` runs before the picture:

```js
export default [
  { name: "add-book", path: "/u/circlehost", caption: "Adding a book by hand",
    action: async (page) => { await page.getByRole("button", { name: "Add a book" }).first().click() } },
]
```

Other options: `--as <email>` (with `SHOT_PASSWORD` for anyone but the two seeded readers), `--signed-out`, `--sizes desktop`, `--out <dir>`. It refuses any `--base` that isn't localhost. In Git Bash, drop the leading slash (`shelf=u/circlehost`), since Bash turns `/u/...` into a Windows path.
