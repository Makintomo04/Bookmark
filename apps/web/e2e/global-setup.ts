import { request, type FullConfig } from "@playwright/test"

// What the server only does once, done before the tests, so no test pays for it out of its 20-second limit:
// 1. The first query connects to the database, up to 19 seconds on a busy PC. A production build has two clients,
//    the site's (lib/db.ts) and the sign-in route's own copy of it, so this asks both about a reader who isn't there.
// 2. `next start` answers its first request, then goes on loading every route's code from disk (Next's
//    preloadEntriesOnStart), and nothing else gets a turn while it does: 15 seconds or more. So the tests begin once
//    it has answered promptly for a few seconds.
const PROMPT_MS = 1_000
const QUIET_MS = 5_000
const GIVE_UP_MS = 180_000

export default async function globalSetup(config: FullConfig) {
  const started = Date.now()
  const seconds = (ms: number) => `${Math.round(ms / 1000)}s`
  const server = await request.newContext({ baseURL: config.projects[0].use.baseURL, timeout: GIVE_UP_MS })

  const profile = await server.get("/api/users/nobody")
  if (profile.status() !== 404) throw new Error(`Asking for a reader who isn't there gave ${profile.status()}, not 404. Can the test server reach its database?`)
  const { csrfToken } = await (await server.get("/api/auth/csrf")).json()
  await server.post("/api/auth/callback/verify-email", { form: { csrfToken, email: "nobody@bookmark.test", token: "none", json: "true" } })
  const connected = Date.now()

  let promptSince = connected
  while (Date.now() - promptSince < QUIET_MS) {
    const asked = Date.now()
    if (asked - connected > GIVE_UP_MS) throw new Error(`The test server was still slow to answer after ${seconds(GIVE_UP_MS)}. Is this computer overloaded?`)
    await (await server.get("/logo.svg")).body()
    if (Date.now() - asked > PROMPT_MS) promptSince = Date.now()
    await new Promise((resolve) => setTimeout(resolve, 100))
  }
  await server.dispose()
  console.log(`The test server reached its database in ${seconds(connected - started)}, then settled in ${seconds(promptSince - connected)}.`)
}
