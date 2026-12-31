// How the staff console orders and words what's waiting, and what each key does. Apart from the database,
// so the tests can run it under plain Node. Who may do what is in lib/staffReportRules.ts.
import { can } from "@/lib/roles";
import { mayActOnReport, type ReportAction, type ReportKind, type ReportStatus } from "@/lib/staffReportRules";

type Staff = { role?: string | null; isStaff?: boolean | null };

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

// ---- Numbers and times ----------------------------------------------------------------------------

const WORDS = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];
// Words up to twelve, then digits: "six", "18".
export const numberWord = (n: number) => WORDS[n] ?? String(n);
const sentence = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
const plural = (n: number, one: string, many = `${one}s`) => (n === 1 ? one : many);

// How long something has waited, for the ribbon and the rows: { n: 2, unit: "days" }.
export function waited(iso: string, now: Date): { n: number; unit: string } {
  const ms = Math.max(0, now.getTime() - new Date(iso).getTime());
  if (ms >= DAY) return { n: Math.floor(ms / DAY), unit: plural(Math.floor(ms / DAY), "day") };
  if (ms >= HOUR) return { n: Math.floor(ms / HOUR), unit: plural(Math.floor(ms / HOUR), "hour") };
  return { n: Math.max(1, Math.floor(ms / MINUTE)), unit: plural(Math.max(1, Math.floor(ms / MINUTE)), "minute") };
}

// The same in a sentence: "two days", "less than an hour".
export function waitedWords(iso: string, now: Date): string {
  if (now.getTime() - new Date(iso).getTime() < HOUR) return "less than an hour";
  const { n, unit } = waited(iso, now);
  return `${numberWord(n)} ${unit}`;
}

// When something happened: "just now", "5 hours ago", "yesterday", "3 days ago", then "on 12 Sep".
export function agoWords(iso: string, now: Date): string {
  const at = new Date(iso);
  const ms = now.getTime() - at.getTime();
  if (ms < MINUTE) return "just now";
  if (ms >= 7 * DAY) return `on ${at.getUTCDate()} ${MONTHS[at.getUTCMonth()]}${at.getUTCFullYear() !== now.getUTCFullYear() ? ` ${at.getUTCFullYear()}` : ""}`;
  const { n, unit } = waited(iso, now);
  return unit === "day" ? "yesterday" : `${n} ${unit} ago`;
}

// How long a reader has been here, beside a first report about them: "Here since March." or "Joined 3 days ago."
export function hereSince(iso: string, now: Date): string {
  const at = new Date(iso);
  if (now.getTime() - at.getTime() < 7 * DAY) return `Joined ${agoWords(iso, now)}.`;
  const sameYear = at.getUTCFullYear() === now.getUTCFullYear();
  if (sameYear && at.getUTCMonth() === now.getUTCMonth()) return "Joined this month.";
  return `Here since ${MONTH_NAMES[at.getUTCMonth()]}${sameYear ? "" : ` ${at.getUTCFullYear()}`}.`;
}

// ---- The order ------------------------------------------------------------------------------------

// Oldest first, so nothing is left at the bottom, except that something this many readers have reported
// goes to the top.
export const MANY_REPORTS = 5;

export function compareWaiting(a: { reportCount: number; since: string }, b: { reportCount: number; since: string }): number {
  return Number(b.reportCount >= MANY_REPORTS) - Number(a.reportCount >= MANY_REPORTS) || a.since.localeCompare(b.since);
}

// ---- The overview's words -------------------------------------------------------------------------

// The overview's headline while something's waiting, from when each came in: ["Six things need you.", "The oldest has waited two days."]
export function waitingHeadline(since: string[], now: Date): [string, string] {
  const oldest = since.reduce((a, b) => (a < b ? a : b));
  return since.length === 1
    ? ["One thing needs you.", `It came in ${waitedWords(oldest, now)} ago.`]
    : [`${sentence(numberWord(since.length))} things need you.`, `The oldest has waited ${waitedWords(oldest, now)}.`];
}

// The line under "Nothing needs you.": what's with an admin (librarians), else when the last report was closed.
export function quietLine({ withAdmin, lastClosedAt }: { withAdmin: number; lastClosedAt: string | null }, now: Date): string | null {
  if (withAdmin) return `${sentence(numberWord(withAdmin))} ${withAdmin === 1 ? "report is" : "reports are"} with an admin.`;
  return lastClosedAt ? `The last report was closed ${agoWords(lastClosedAt, now)}.` : null;
}

// Under the count of new readers. `lastWeek` is up to the same point last week, so a Monday isn't set
// against seven days.
export function newReadersLine({ week, lastWeek, fromCards, fromCardsEver }: { week: number; lastWeek: number; fromCards: number; fromCardsEver: number }): string {
  const more = week - lastWeek;
  const change = more === 0 ? "The same as this time last week." : `${sentence(numberWord(Math.abs(more)))} ${more > 0 ? "more" : "fewer"} than this time last week.`;
  if (!fromCardsEver) return change;
  return `${change} ${sentence(fromCards ? numberWord(fromCards) : "none")} came from a Wrap card, ${fromCardsEver} in all.`;
}

// A librarian's own week, from the actions they logged: "Five reports closed, two catalogue fixes."
export function ownWeekLine(actions: string[]): string {
  const count = (test: (action: string) => boolean) => actions.filter(test).length;
  const passed = count((a) => a === "report.escalate");
  const closed = count((a) => /^report\.(dismiss|hide|hide_rating|resolve)$/.test(a));
  const lists = count((a) => a.startsWith("list."));
  const catalogue = count((a) => /^(work|edition|author|series)\./.test(a));
  const other = actions.length - closed - passed - lists - catalogue;
  const parts = ([
    [closed, "report closed", "reports closed"], [passed, "passed to an admin", "passed to an admin"],
    [catalogue, "catalogue fix", "catalogue fixes"], [lists, "change to a list", "changes to lists"], [other, "other thing", "other things"],
  ] as const).filter(([n]) => n > 0).map(([n, one, many]) => `${numberWord(n)} ${plural(n, one, many)}`);
  return parts.length ? `${sentence(parts.join(", "))}.` : "Nothing in the log yet this week.";
}

// ---- A report's words -----------------------------------------------------------------------------

// Its reasons, the most given first: "Abusive or harassing (3), Spoilers not marked".
export function reasonsLine(reasons: Record<string, number>): string {
  const sorted = Object.entries(reasons).sort((a, b) => b[1] - a[1]);
  return sorted.map(([reason, n]) => (sorted.length > 1 && n > 1 ? `${reason} (${n})` : reason)).join(", ");
}

// After the reasons. A wrong book detail is sent in, not reported against anyone.
export const reportedBy = (kind: ReportKind, n: number) => `${kind === "book" ? "from" : "reported by"} ${numberWord(n)} ${plural(n, "reader")}`;

// Under the title in a list: "Spoiler posted too early, 3 reports".
export function rowLine(reasons: Record<string, number>, reportCount: number): string {
  const [top, ...others] = Object.entries(reasons).sort((a, b) => b[1] - a[1]).map(([reason]) => reason);
  return `${top}${others.length ? " and more" : ""}, ${reportCount} ${plural(reportCount, "report")}`;
}

// "Suspended for 30 days, 11 days left", beside an appeal.
export function suspensionLine({ suspendedAt, suspendedUntil }: { suspendedAt: string | null; suspendedUntil: string | null }, now: Date): string {
  if (!suspendedAt) return "No longer suspended";
  if (!suspendedUntil) return "Suspended with no end date";
  const left = Math.ceil((new Date(suspendedUntil).getTime() - now.getTime()) / DAY);
  if (left <= 0) return "Their suspension has run out";
  const total = Math.round((new Date(suspendedUntil).getTime() - new Date(suspendedAt).getTime()) / DAY);
  return `Suspended for ${total} ${plural(total, "day")}, ${left} left`;
}

// ---- What can be done with it, and the keys -------------------------------------------------------

// "fix" opens the book in the catalogue editor; the rest are lib/staffReports.ts actOnReport's actions.
export type ChoiceId = ReportAction | "fix";
export interface Choice {
  id: ChoiceId;
  label: string;
  key: string;
  // Asked in place of the buttons before it happens.
  ask: string;
  yes: string;
  // Asked on a click too, not only from the keyboard: it takes something down, or closes the report for good.
  asksOnClick: boolean;
  // Takes something down.
  destructive: boolean;
  // Said once it's done.
  done: string;
}

const HIDE: Record<Exclude<ReportKind, "book">, Pick<Choice, "label" | "ask" | "yes" | "done">> = {
  comment: { label: "Remove comment", ask: "Remove this comment for everyone?", yes: "Remove it", done: "Comment removed" },
  review: { label: "Hide review", ask: "Hide this review?", yes: "Hide it", done: "Review hidden" },
  list: { label: "Hide list", ask: "Hide this list?", yes: "Hide it", done: "List hidden" },
};

interface Waiting {
  kind: ReportKind;
  status: ReportStatus;
  // Already taken down.
  removed: boolean;
  // Whose it is; null for books.
  authorId: string | null;
  // A reader asking for their hand-typed book to be added, not a mistake in one.
  isRequest: boolean;
}

// The choices on a waiting report, for this person, in order. The buttons and the keys are both drawn from
// this, so a key never does something that isn't on screen. Empty for a closed report, and for a librarian
// once it's with an admin.
export function reportChoices(entry: Waiting, user: Staff | null | undefined): Choice[] {
  if (entry.status === "ACTIONED" || entry.status === "DISMISSED") return [];
  const choices: Choice[] = [];
  const add = (choice: Choice) => {
    if (choice.id === "fix" ? can(user, "catalogue.edit") && mayActOnReport(user, entry.status, "resolve") : mayActOnReport(user, entry.status, choice.id)) choices.push(choice);
  };
  if (entry.kind === "book") {
    add({ id: "fix", label: entry.isRequest ? "Check the book" : "Fix the book", key: "f", ask: "", yes: "", asksOnClick: false, destructive: false, done: "" });
    add(entry.isRequest
      ? { id: "resolve", label: "It’s added", key: "m", ask: "Mark this one added?", yes: "It’s added", asksOnClick: false, destructive: false, done: "Marked added" }
      : { id: "resolve", label: "It’s fixed", key: "m", ask: "Mark this one fixed?", yes: "It’s fixed", asksOnClick: false, destructive: false, done: "Marked fixed" });
    add({ id: "dismiss", label: entry.isRequest ? "Leave it out" : "Nothing wrong", key: "l", ask: "Close this without changing anything?", yes: "Close it", asksOnClick: true, destructive: false, done: "Closed, nothing changed" });
    return choices;
  }
  if (!entry.removed) {
    add({ id: "hide", key: "r", asksOnClick: true, destructive: true, ...HIDE[entry.kind] });
    if (entry.kind === "review") add({ id: "hide_rating", label: "Hide rating too", key: "b", ask: "Hide this review and its rating?", yes: "Hide both", asksOnClick: true, destructive: true, done: "Review and rating hidden" });
  }
  add(entry.removed
    ? { id: "dismiss", label: "Close the report", key: "l", ask: "Close the report?", yes: "Close it", asksOnClick: true, destructive: false, done: "Report closed" }
    : { id: "dismiss", label: "Leave it up", key: "l", ask: "Leave it up and close the report?", yes: "Leave it up", asksOnClick: true, destructive: false, done: "Left up" });
  // Admins have nobody to pass it to.
  if (entry.authorId && !can(user, "users.suspend")) {
    add({ id: "escalate", label: "Pass to an admin", key: "e", ask: "Pass this to an admin?", yes: "Pass it on", asksOnClick: false, destructive: false, done: "Passed to an admin" });
  }
  return choices;
}

export type KeyCommand = { type: "choose"; choice: Choice } | { type: "note" } | { type: "next" } | { type: "previous" };

// What a key press means on an open report, or null for nothing. A choice from here is only ever asked
// about (the panel's confirm step), never done. Nothing happens while someone is typing, with Ctrl, Alt or
// Cmd held, on a key held down, or while a choice is already being asked about.
export function keyCommand(
  press: { key: string; ctrlKey: boolean; metaKey: boolean; altKey: boolean; repeat: boolean; typing: boolean },
  state: { on: boolean; asking: boolean; choices: Choice[]; hasNote: boolean },
): KeyCommand | null {
  if (!state.on || state.asking || press.typing || press.repeat || press.ctrlKey || press.metaKey || press.altKey) return null;
  const key = press.key.toLowerCase();
  if (key === "j") return { type: "next" };
  if (key === "k") return { type: "previous" };
  if (key === "n") return state.hasNote ? { type: "note" } : null;
  const choice = state.choices.find((c) => c.key === key);
  return choice ? { type: "choose", choice } : null;
}
