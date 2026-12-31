import prisma from "@/lib/db";
import { can } from "@/lib/roles";
import { hasPageWhere } from "@/lib/workPages";
import { compareWaiting } from "@/lib/staffQueueRules";
import { escalatedItemIds, openReportWhere, reportQueue, reportRows, type EntryCover, type QueueEntry } from "@/lib/staffReports";
import { activityWindows, REPORT_KINDS, REPORTED_ITEM_FIELD, type ReportKind } from "@/lib/staffReportRules";

// /staff's overview, the counts on the staff tabs and the badge on the Staff link. Counts are of reported
// things, not reports, so they match the queue: ten reports of one list are one.

export interface ReportCounts {
  // Waiting for a librarian, by kind, and in all. Escalated items aren't in these.
  open: Record<ReportKind, number>;
  openTotal: number;
  escalated: number;
}

// Someone to draw an avatar for.
export interface Face {
  id: string;
  username: string | null;
  image: string | null;
  favColour: string | null;
}
const FACE = { id: true, username: true, image: true, favColour: true } as const;

export interface StaffActivity {
  actorId: string;
  // Null once the account's gone.
  who: Face | null;
  today: number;
  week: number;
}

export async function reportCounts(): Promise<ReportCounts> {
  const escalatedIds = await escalatedItemIds();
  const waiting = await Promise.all(REPORT_KINDS.map(async (kind) => {
    const field = REPORTED_ITEM_FIELD[kind];
    const rows = await reportRows(kind).findMany({ where: openReportWhere, select: { [field]: true }, distinct: [field] });
    const escalated = new Set(escalatedIds[kind]);
    return rows.filter((r) => !escalated.has(r[field] as string)).length;
  }));
  const open = Object.fromEntries(REPORT_KINDS.map((kind, i) => [kind, waiting[i]])) as Record<ReportKind, number>;
  return {
    open,
    openTotal: waiting.reduce((a, b) => a + b, 0),
    escalated: REPORT_KINDS.reduce((sum, kind) => sum + escalatedIds[kind].length, 0),
  };
}

// Staff actions today and this week, by person, busiest first. Admins only (staff.log).
export async function staffActivity(now = new Date()): Promise<StaffActivity[]> {
  const { today, week } = activityWindows(now);
  const rows = await prisma.staffAction.findMany({ where: { createdAt: { gte: week } }, select: { actorId: true, createdAt: true } });
  const byActor = new Map<string, { today: number; week: number }>();
  for (const r of rows) {
    const counts = byActor.get(r.actorId) ?? { today: 0, week: 0 };
    counts.week++;
    if (r.createdAt >= today) counts.today++;
    byActor.set(r.actorId, counts);
  }
  const users = await prisma.user.findMany({ where: { id: { in: Array.from(byActor.keys()) } }, select: FACE });
  const whoOf = new Map(users.map((u) => [u.id, u]));
  return Array.from(byActor, ([actorId, counts]) => ({ actorId, who: whoOf.get(actorId) ?? null, ...counts }))
    .sort((a, b) => b.week - a.week || b.today - a.today);
}

// What a librarian has done this week, from their own log. Like that log, it leaves out anything done to an account.
export async function ownWeek(userId: string, now = new Date()): Promise<string[]> {
  const rows = await prisma.staffAction.findMany({
    where: { createdAt: { gte: activityWindows(now).week }, actorId: userId, targetType: { not: "user" } }, select: { action: true },
  });
  return rows.map((r) => r.action);
}

// A suspended reader's appeal waiting for an admin to decide (lib/staffAppeals.ts).
export interface WaitingAppeal {
  id: string;
  reader: Face;
  summary: string;
  openedAt: string;
  suspendedAt: string | null;
  suspendedUntil: string | null;
}

export const openAppealCount = () => prisma.appeal.count({ where: { status: "OPEN" } });

export async function openAppeals(): Promise<WaitingAppeal[]> {
  const appeals = await prisma.appeal.findMany({ where: { status: "OPEN" }, orderBy: { createdAt: "asc" }, select: { id: true, userId: true, summary: true, createdAt: true } });
  const readers = await prisma.user.findMany({ where: { id: { in: appeals.map((a) => a.userId) } }, select: { ...FACE, suspendedAt: true, suspendedUntil: true } });
  const readerOf = new Map(readers.map((r) => [r.id, r]));
  return appeals.flatMap((a) => {
    const found = readerOf.get(a.userId);
    if (!found) return [];
    const { suspendedAt, suspendedUntil, ...reader } = found;
    return [{
      id: a.id, reader, summary: a.summary, openedAt: a.createdAt.toISOString(),
      suspendedAt: suspendedAt?.toISOString() ?? null, suspendedUntil: suspendedUntil?.toISOString() ?? null,
    }];
  });
}

const DAY = 24 * 60 * 60 * 1000;
const PILE = 6;

export interface NewReaders {
  // This week, from Monday (UTC, like the activity counts), and up to the same point last week.
  week: number;
  lastWeek: number;
  // Of those, the ones who came through a Wrap card's link (User.signupSource, packages/shared/src/signupSource.ts), and in all.
  fromCards: number;
  fromCardsEver: number;
  newest: Face[];
}

export async function newReaders(now = new Date()): Promise<NewReaders> {
  const { week: since } = activityWindows(now);
  const before = (d: Date) => new Date(d.getTime() - 7 * DAY);
  const [week, lastWeek, fromCards, fromCardsEver, newest] = await Promise.all([
    prisma.user.count({ where: { createdAt: { gte: since } } }),
    prisma.user.count({ where: { createdAt: { gte: before(since), lt: before(now) } } }),
    prisma.user.count({ where: { signupSource: "card", createdAt: { gte: since } } }),
    prisma.user.count({ where: { signupSource: "card" } }),
    prisma.user.findMany({ where: { createdAt: { gte: since } }, orderBy: { createdAt: "desc" }, take: PILE, select: FACE }),
  ]);
  return { week, lastWeek, fromCards, fromCardsEver, newest };
}

const SHELF = 9;

export interface NewBooks {
  // Whether they were all added in the last seven days. In a slow week the shelf is filled with the newest there are.
  thisWeek: boolean;
  books: (EntryCover & { workId: string })[];
}

// The newest books in the catalogue with a page and a cover, for the shelf on a quiet overview. By id, which
// starts with when it was added and is already in order. Hand-typed books nobody has checked are left out.
export async function newBooks(now = new Date()): Promise<NewBooks> {
  const works = await prisma.work.findMany({
    where: { ...hasPageWhere, coverUrl: { not: null } }, orderBy: { id: "desc" }, take: SHELF,
    select: { id: true, title: true, authors: true, coverUrl: true, createdAt: true },
  });
  return {
    thisWeek: works.every((w) => now.getTime() - w.createdAt.getTime() < 7 * DAY),
    books: works.map((w) => ({ workId: w.id, title: w.title, author: w.authors[0] ?? "", coverImage: w.coverUrl ?? "", cardColour: null })),
  };
}

// The last few decisions. Reads enough reports to find them when one thing had many.
async function lastClosed(count = 3): Promise<QueueEntry[]> {
  return (await reportQueue("closed", { take: 25 })).slice(0, count);
}

export interface StaffDesk {
  // When this was read. Waiting times are worked out from it, so the server and the browser agree.
  asOf: string;
  // Waiting on this person, in the order to take them. Admins get what was passed to them too.
  reports: QueueEntry[];
  // Admins only (users.suspend).
  appeals: WaitingAppeal[];
  // For librarians: how many reports are with an admin.
  withAdmin: number;
  // Admins only (staff.log).
  readers: NewReaders | null;
  activity: StaffActivity[] | null;
  // The rest of the team (log.own): their own actions this week.
  ownWeek: string[] | null;
  lastClosed: QueueEntry[];
  // Only when nothing's waiting.
  newBooks: NewBooks | null;
}

type Viewer = { id: string; role?: string | null; isStaff?: boolean | null };

// Everything on the overview, for this person. Each part is only read for those who may see it.
export async function staffDesk(viewer: Viewer, now = new Date()): Promise<StaffDesk> {
  const isAdmin = can(viewer, "users.suspend");
  const seesLog = can(viewer, "staff.log");
  const [open, escalated, appeals, escalatedIds, readers, activity, own] = await Promise.all([
    reportQueue("open"),
    isAdmin ? reportQueue("escalated") : [],
    isAdmin ? openAppeals() : [],
    isAdmin ? null : escalatedItemIds(),
    seesLog ? newReaders(now) : null,
    seesLog ? staffActivity(now) : null,
    !seesLog && can(viewer, "log.own") ? ownWeek(viewer.id, now) : null,
  ]);
  const reports = [...open, ...escalated].sort((a, b) => compareWaiting({ ...a, since: a.firstReportedAt }, { ...b, since: b.firstReportedAt }));
  const quiet = reports.length + appeals.length === 0;
  const [closed, books] = await Promise.all([
    quiet || !seesLog ? lastClosed() : [],
    quiet && can(viewer, "catalogue.edit") ? newBooks(now) : null,
  ]);
  return {
    asOf: now.toISOString(), reports, appeals, readers, activity, ownWeek: own, lastClosed: closed, newBooks: books,
    withAdmin: escalatedIds ? REPORT_KINDS.reduce((sum, kind) => sum + escalatedIds[kind].length, 0) : 0,
  };
}
