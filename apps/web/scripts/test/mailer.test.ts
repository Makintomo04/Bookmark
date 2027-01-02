// Mail transport (lib/mailer.ts mailTransportFor): production never falls back to the Ethereal test
// inbox, so verification, password-reset and magic-link emails can't silently vanish.
//
//   node --import ./scripts/test/register.mjs --test scripts/test/mailer.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { mailTransportFor } from "@/lib/mailer";

test("an SMTP host is used wherever it's set", () => {
  assert.equal(mailTransportFor({ NODE_ENV: "production", EMAIL_SERVER_HOST: "smtp.example.com" }), "smtp");
  assert.equal(mailTransportFor({ NODE_ENV: "development", EMAIL_SERVER_HOST: "smtp.example.com" }), "smtp");
});

test("production without an SMTP host refuses instead of using a test inbox", () => {
  assert.throws(() => mailTransportFor({ NODE_ENV: "production" }), /EMAIL_SERVER_HOST/);
  assert.throws(() => mailTransportFor({ NODE_ENV: "production", EMAIL_SERVER_HOST: "" }), /EMAIL_SERVER_HOST/);
});

test("development without an SMTP host uses the Ethereal test inbox", () => {
  assert.equal(mailTransportFor({ NODE_ENV: "development" }), "ethereal");
  assert.equal(mailTransportFor({ NODE_ENV: "test" }), "ethereal");
});

test("the end-to-end outbox is used in development, never on a real production site", () => {
  assert.equal(mailTransportFor({ NODE_ENV: "development", MAIL_OUTBOX_DIR: "e2e/.outbox" }), "outbox");
  assert.equal(mailTransportFor({ NODE_ENV: "development", MAIL_OUTBOX_DIR: "e2e/.outbox", EMAIL_SERVER_HOST: "smtp.example.com" }), "outbox");
  assert.equal(mailTransportFor({ NODE_ENV: "production", MAIL_OUTBOX_DIR: "e2e/.outbox", EMAIL_SERVER_HOST: "smtp.example.com" }), "smtp");
  assert.throws(() => mailTransportFor({ NODE_ENV: "production", MAIL_OUTBOX_DIR: "e2e/.outbox" }), /EMAIL_SERVER_HOST/);
  for (const NEXTAUTH_URL of ["https://bookmark.example", "https://localhost.example", "http://localhost.example:3040", "https://bookmark.example/?next=http://localhost:3040", "not a url", ""]) {
    assert.equal(mailTransportFor({ NODE_ENV: "production", MAIL_OUTBOX_DIR: "e2e/.outbox", EMAIL_SERVER_HOST: "smtp.example.com", NEXTAUTH_URL }), "smtp", NEXTAUTH_URL);
  }
});

test("the end-to-end tests' own production build, served on localhost, uses the outbox when it's set", () => {
  const local = { NODE_ENV: "production", NEXTAUTH_URL: "http://localhost:3040" };
  assert.equal(mailTransportFor({ ...local, MAIL_OUTBOX_DIR: "e2e/.outbox" }), "outbox");
  assert.equal(mailTransportFor({ ...local, EMAIL_SERVER_HOST: "smtp.example.com" }), "smtp");
  assert.throws(() => mailTransportFor(local), /EMAIL_SERVER_HOST/);
});
