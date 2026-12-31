// How the staff console orders and words what's waiting, and what each key does (lib/staffQueueRules.ts). The keys
// matter most: one only ever asks, and none of them does anything while someone is typing. No database.
//
//   node --import ./scripts/test/register.mjs --test scripts/test/staffQueue.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  agoWords, compareWaiting, hereSince, keyCommand, newReadersLine, numberWord, ownWeekLine, quietLine, reasonsLine, reportChoices, reportedBy, rowLine,
  suspensionLine, waited, waitedWords, waitingHeadline,
} from "@/lib/staffQueueRules";
import { actionAllowed, mayActOnReport, REPORT_KINDS, type ReportStatus } from "@/lib/staffReportRules";

const reader = { role: "READER" };
const librarian = { role: "LIBRARIAN" };
const admin = { role: "ADMIN" };
const now = new Date("2026-12-30T12:00:00Z");
const hoursAgo = (h: number) => new Date(now.getTime() - h * 3_600_000).toISOString();

const waiting = { kind: "review", status: "OPEN", removed: false, authorId: "a", isRequest: false } as const;
const ids = (choices: { id: string }[]) => choices.map((c) => c.id);

test("a librarian and an admin are offered the same choices, but only a librarian can pass it on", () => {
  assert.deepEqual(ids(reportChoices(waiting, librarian)), ["hide", "hide_rating", "dismiss", "escalate"]);
  assert.deepEqual(ids(reportChoices(waiting, admin)), ["hide", "hide_rating", "dismiss"]);
  assert.deepEqual(ids(reportChoices({ ...waiting, kind: "comment" }, librarian)), ["hide", "dismiss", "escalate"]);
  assert.deepEqual(ids(reportChoices({ ...waiting, kind: "list" }, admin)), ["hide", "dismiss"]);
  assert.deepEqual(ids(reportChoices({ ...waiting, kind: "book", authorId: null }, librarian)), ["fix", "resolve", "dismiss"]);
  assert.deepEqual(reportChoices(waiting, reader), []);
});

test("once it's with an admin a librarian has nothing to press, and a closed report offers nothing to anyone", () => {
  for (const kind of REPORT_KINDS) {
    const passed = { ...waiting, kind, status: "ESCALATED" as const, authorId: kind === "book" ? null : "a" };
    assert.deepEqual(reportChoices(passed, librarian), [], kind);
    assert.ok(reportChoices(passed, admin).length > 0, kind);
    for (const status of ["ACTIONED", "DISMISSED"] as const) assert.deepEqual(reportChoices({ ...passed, status }, admin), [], kind);
  }
});

test("nothing is offered that the server would refuse", () => {
  for (const user of [reader, librarian, admin]) for (const kind of REPORT_KINDS) for (const status of ["OPEN", "ESCALATED"] as ReportStatus[]) {
    for (const { id } of reportChoices({ ...waiting, kind, status }, user)) {
      if (id === "fix") continue;
      assert.ok(actionAllowed(kind, id) && mayActOnReport(user, status, id), `${user.role} ${kind} ${status} ${id}`);
    }
  }
});

test("something already taken down can only be closed or passed on", () => {
  assert.deepEqual(ids(reportChoices({ ...waiting, removed: true }, librarian)), ["dismiss", "escalate"]);
});

test("taking something down always asks first, by click or key, and each key is used once", () => {
  for (const kind of REPORT_KINDS) for (const user of [librarian, admin]) {
    const choices = reportChoices({ ...waiting, kind }, user);
    assert.equal(new Set(choices.map((c) => c.key)).size, choices.length, kind);
    for (const c of choices) {
      if (c.id === "hide" || c.id === "hide_rating") assert.ok(c.destructive && c.asksOnClick, `${kind} ${c.id}`);
      if (c.id !== "fix") assert.ok(c.ask && c.yes && c.done, `${kind} ${c.id}`);
      assert.ok(!["j", "k", "n"].includes(c.key), `${kind} ${c.id}`);
    }
  }
});

const press = { key: "r", ctrlKey: false, metaKey: false, altKey: false, repeat: false, typing: false };
const state = { on: true, asking: false, choices: reportChoices(waiting, librarian), hasNote: true };

test("a key finds its choice, the note, or the next report", () => {
  for (const [key, id] of [["r", "hide"], ["R", "hide"], ["b", "hide_rating"], ["l", "dismiss"], ["e", "escalate"]]) {
    const command = keyCommand({ ...press, key }, state);
    assert.equal(command?.type === "choose" && command.choice.id, id, key);
  }
  assert.deepEqual(keyCommand({ ...press, key: "n" }, state), { type: "note" });
  assert.deepEqual(keyCommand({ ...press, key: "j" }, state), { type: "next" });
  assert.deepEqual(keyCommand({ ...press, key: "k" }, state), { type: "previous" });
  assert.equal(keyCommand({ ...press, key: "x" }, state), null);
  assert.equal(keyCommand({ ...press, key: "Enter" }, state), null);
  // Not offered, so its key does nothing.
  assert.equal(keyCommand({ ...press, key: "e" }, { ...state, choices: reportChoices(waiting, admin) }), null);
});

test("no key does anything while typing, with a modifier, held down, already asked, or switched off", () => {
  for (const key of ["r", "b", "l", "e", "n", "j", "k"]) {
    for (const held of ["typing", "ctrlKey", "metaKey", "altKey", "repeat"]) assert.equal(keyCommand({ ...press, key, [held]: true }, state), null, `${key} ${held}`);
    assert.equal(keyCommand({ ...press, key }, { ...state, asking: true }), null, `${key} asking`);
    assert.equal(keyCommand({ ...press, key }, { ...state, on: false }), null, `${key} off`);
  }
});

test("the oldest comes first, unless five readers have reported something newer", () => {
  const items = [
    { id: "new", reportCount: 1, since: hoursAgo(1) }, { id: "four", reportCount: 4, since: hoursAgo(9) },
    { id: "five", reportCount: 5, since: hoursAgo(2) }, { id: "old", reportCount: 1, since: hoursAgo(50) }, { id: "seven", reportCount: 7, since: hoursAgo(1) },
  ];
  assert.deepEqual(items.sort(compareWaiting).map((i) => i.id), ["five", "seven", "old", "four", "new"]);
});

test("the headline counts what's waiting and says how long the oldest has been", () => {
  assert.deepEqual(waitingHeadline([hoursAgo(3), hoursAgo(52), hoursAgo(9)], now), ["Three things need you.", "The oldest has waited two days."]);
  assert.deepEqual(waitingHeadline([hoursAgo(9)], now), ["One thing needs you.", "It came in nine hours ago."]);
  assert.deepEqual(waitingHeadline([hoursAgo(0.2)], now), ["One thing needs you.", "It came in less than an hour ago."]);
  assert.equal(waitingHeadline(Array(14).fill(hoursAgo(1)), now)[0], "14 things need you.");
});

test("with nothing waiting it says what's with an admin, or when the last report was closed", () => {
  assert.equal(quietLine({ withAdmin: 0, lastClosedAt: hoursAgo(26) }, now), "The last report was closed yesterday.");
  assert.equal(quietLine({ withAdmin: 0, lastClosedAt: "2026-09-12T10:00:00Z" }, now), "The last report was closed on 12 Sep.");
  assert.equal(quietLine({ withAdmin: 1, lastClosedAt: hoursAgo(26) }, now), "One report is with an admin.");
  assert.equal(quietLine({ withAdmin: 3, lastClosedAt: null }, now), "Three reports are with an admin.");
  assert.equal(quietLine({ withAdmin: 0, lastClosedAt: null }, now), null);
});

test("times and numbers read as words", () => {
  assert.equal(numberWord(12), "twelve");
  assert.equal(numberWord(13), "13");
  assert.deepEqual(waited(hoursAgo(0.001), now), { n: 1, unit: "minute" });
  assert.deepEqual(waited(hoursAgo(0.5), now), { n: 30, unit: "minutes" });
  assert.deepEqual(waited(hoursAgo(24), now), { n: 1, unit: "day" });
  assert.equal(waitedWords(hoursAgo(1), now), "one hour");
  assert.equal(agoWords(hoursAgo(0), now), "just now");
  assert.equal(agoWords(hoursAgo(5), now), "5 hours ago");
  assert.equal(agoWords(hoursAgo(72), now), "3 days ago");
  assert.equal(agoWords("2025-12-01T10:00:00Z", now), "on 1 Dec 2025");
  assert.equal(hereSince(hoursAgo(72), now), "Joined 3 days ago.");
  assert.equal(hereSince("2026-12-02T10:00:00Z", now), "Joined this month.");
  assert.equal(hereSince("2026-03-02T10:00:00Z", now), "Here since March.");
  assert.equal(hereSince("2024-03-02T10:00:00Z", now), "Here since March 2024.");
});

test("reasons read with the most given first", () => {
  const reasons = { "Something else": 1, "Abusive or harassing": 3 };
  assert.equal(reasonsLine(reasons), "Abusive or harassing (3), Something else");
  assert.equal(reasonsLine({ "Spoilers not marked": 2 }), "Spoilers not marked");
  assert.equal(rowLine(reasons, 4), "Abusive or harassing and more, 4 reports");
  assert.equal(rowLine({ "Spoilers not marked": 1 }, 1), "Spoilers not marked, 1 report");
  assert.equal(reportedBy("review", 1), "reported by one reader");
  assert.equal(reportedBy("book", 3), "from three readers");
});

test("the week's lines", () => {
  assert.equal(newReadersLine({ week: 18, lastWeek: 12, fromCards: 5, fromCardsEver: 40 }), "Six more than this time last week. Five came from a Wrap card, 40 in all.");
  assert.equal(newReadersLine({ week: 2, lastWeek: 3, fromCards: 0, fromCardsEver: 7 }), "One fewer than this time last week. None came from a Wrap card, 7 in all.");
  assert.equal(newReadersLine({ week: 2, lastWeek: 2, fromCards: 0, fromCardsEver: 0 }), "The same as this time last week.");
  assert.equal(ownWeekLine(["report.hide", "report.dismiss", "report.escalate", "work.edit", "ratings.dismiss"]), "Two reports closed, one passed to an admin, one catalogue fix, one other thing.");
  assert.equal(ownWeekLine([]), "Nothing in the log yet this week.");
});

test("an appeal says how long the suspension has left", () => {
  assert.equal(suspensionLine({ suspendedAt: "2026-12-11T12:00:00Z", suspendedUntil: "2027-01-10T12:00:00Z" }, now), "Suspended for 30 days, 11 left");
  assert.equal(suspensionLine({ suspendedAt: "2026-12-11T12:00:00Z", suspendedUntil: null }, now), "Suspended with no end date");
  assert.equal(suspensionLine({ suspendedAt: "2026-11-11T12:00:00Z", suspendedUntil: "2026-12-11T12:00:00Z" }, now), "Their suspension has run out");
  assert.equal(suspensionLine({ suspendedAt: null, suspendedUntil: null }, now), "No longer suspended");
});
