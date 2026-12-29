import { NextResponse } from "next/server";
import prisma from "@/lib/db";
import { requireUser } from "@/lib/apiAuth";
import { rateLimit, tooManyRequestsMessage } from "@/lib/rateLimit";
import { circleProgress, createBuddyReadSchema, nextUnlock, progressPercent } from "@/lib/buddyReads";
import { blockedAmong, buddyReadError, canHostAnotherCircle, createCircle, hostingRefusal, isBlockedEitherWay, isObjectId, parseBody } from "@/lib/buddyReadsServer";
import { circlePercent, needsLength, progressSelect } from "@/lib/progress";
import { staffBadgeOf, staffBadgeSelect } from "@/lib/staffBadge";
import { notSuspendedWhere } from "@/lib/privacy";

// The reader's reading circles (newest first) with everyone's progress, and invites waiting for them.
// ?bookId= narrows it to the reading circles that shelf book is in (the book modal's entry point).
export async function GET(req: Request) {
  const { user: currentUser, response } = await requireUser();
  if (response) return response;

  const bookId = new URL(req.url).searchParams.get("bookId");
  if (bookId !== null && !isObjectId(bookId)) return NextResponse.json({ buddyReads: [], invites: [] });
  const mine = await prisma.buddyReadMember.findMany({
    where: { userId: currentUser.id, ...(bookId && { bookId }) },
    orderBy: { joinedAt: "desc" },
    take: 100,
    include: { buddyRead: true },
  });
  const buddyReadIds = mine.map((m) => m.buddyReadId);

  const [allMembers, invites] = await Promise.all([
    prisma.buddyReadMember.findMany({ where: { buddyReadId: { in: buddyReadIds } }, orderBy: { joinedAt: "asc" } }),
    bookId ? Promise.resolve([]) : prisma.buddyReadInvite.findMany({
      where: { inviteeId: currentUser.id },
      orderBy: { createdAt: "desc" },
      take: 20,
      include: { buddyRead: true },
    }),
  ]);
  const userIds = Array.from(new Set([...allMembers.map((m) => m.userId), ...invites.map((i) => i.inviterId)]));
  const [users, books] = await Promise.all([
    prisma.user.findMany({ where: { id: { in: userIds } }, select: { id: true, username: true, displayName: true, image: true, favColour: true, ...staffBadgeSelect } }),
    prisma.book.findMany({ where: { id: { in: allMembers.map((m) => m.bookId) } }, select: { id: true, userId: true, ...progressSelect } }),
  ]);
  // Whether they may start another: the list page and the new-circle form say so before the server has to.
  const hosting = bookId ? null : await canHostAnotherCircle(currentUser.id);
  const userById = new Map(users.map((u) => [u.id, u]));
  const bookById = new Map(books.map((b) => [b.id, b]));
  // A club's books say which club they're for.
  const clubIds = Array.from(new Set(mine.flatMap((m) => (m.buddyRead.clubId ? [m.buddyRead.clubId] : []))));
  const clubs = clubIds.length > 0 ? await prisma.club.findMany({ where: { id: { in: clubIds } }, select: { id: true, name: true } }) : [];
  const clubById = new Map(clubs.map((c) => [c.id, c]));

  const blocked = new Set<string>();
  for (const id of userIds) if (id !== currentUser.id && (await isBlockedEitherWay(currentUser.id, id))) blocked.add(id);

  // For one book, the next comments each circle has waiting (the app's book page). Not for the whole list.
  const comments = bookId && buddyReadIds.length > 0
    ? await prisma.buddyReadComment.findMany({
        where: { buddyReadId: { in: buddyReadIds } },
        orderBy: { position: "asc" },
        take: 2000,
        select: { buddyReadId: true, userId: true, position: true, parentId: true, deletedAt: true },
      })
    : [];
  const writerIds = Array.from(new Set(comments.map((c) => c.userId).filter((id) => id !== currentUser.id)));
  const [suspendedWriters, blockedWriters] = writerIds.length > 0
    ? await Promise.all([
        prisma.user.findMany({ where: { id: { in: writerIds }, NOT: notSuspendedWhere() }, select: { id: true } }),
        blockedAmong(currentUser.id, writerIds),
      ])
    : [[], new Set<string>()];
  const hiddenWriters = new Set([...blockedWriters, ...suspendedWriters.map((u) => u.id)]);

  const buddyReads = mine.map(({ buddyRead }) => {
    const members = allMembers
      .filter((m) => m.buddyReadId === buddyRead.id && userById.has(m.userId) && !blocked.has(m.userId))
      .map((m) => {
        const u = userById.get(m.userId)!;
        const book = bookById.get(m.bookId);
        return { userId: u.id, username: u.username, displayName: u.displayName, image: u.image, favColour: u.favColour, staffBadge: staffBadgeOf(u), progress: circleProgress(book?.userId === u.id ? circlePercent(book) : 0, m.notifiedProgress) };
      });
    const own = bookId ? bookById.get(bookId) : null;
    const myProgress = members.find((m) => m.userId === currentUser.id)?.progress ?? 0;
    return {
      id: buddyRead.id,
      title: buddyRead.title,
      author: buddyRead.author,
      coverImage: buddyRead.coverImage,
      cardColour: buddyRead.cardColour,
      status: buddyRead.status,
      startsAt: buddyRead.startsAt.toISOString(),
      isHost: buddyRead.hostId === currentUser.id,
      club: (buddyRead.clubId && clubById.get(buddyRead.clubId)) || null,
      myProgress,
      members,
      ...(bookId && {
        nextUnlock: nextUnlock(comments.filter((c) => c.buddyReadId === buddyRead.id), { userId: currentUser.id, progress: myProgress }, hiddenWriters),
        // Their place doesn't count here until they say how long their copy is, as the circle's own page asks.
        lengthNeeded: needsLength(own) && progressPercent(own) > myProgress,
      }),
    };
  });

  return NextResponse.json({
    buddyReads,
    hosting,
    invites: invites
      .filter((i) => i.buddyRead.status !== "ARCHIVED" && userById.has(i.inviterId) && !blocked.has(i.inviterId))
      .map((i) => ({
        id: i.id,
        createdAt: i.createdAt.toISOString(),
        inviter: { username: userById.get(i.inviterId)!.username, displayName: userById.get(i.inviterId)!.displayName, image: userById.get(i.inviterId)!.image, favColour: userById.get(i.inviterId)!.favColour, staffBadge: staffBadgeOf(userById.get(i.inviterId)) },
        buddyRead: { id: i.buddyRead.id, title: i.buddyRead.title, author: i.buddyRead.author, coverImage: i.buddyRead.coverImage, cardColour: i.buddyRead.cardColour, inviteCode: i.buddyRead.inviteCode },
      })),
  });
}

// Starts a reading circle for a book on the host's shelf. The host is its first member.
export async function POST(req: Request) {
  const { user: currentUser, response } = await requireUser("Sign in to start a reading circle.");
  if (response) return response;

  const parsed = await parseBody(req, createBuddyReadSchema);
  if (parsed.response) return parsed.response;
  const { bookId, startsAt, schedule } = parsed.data;

  const limit = rateLimit(`buddy-read-create:${currentUser.id}`, 10, 60 * 60 * 1000);
  if (!limit.ok) return buddyReadError(tooManyRequestsMessage, 429);

  const book = isObjectId(bookId) ? await prisma.book.findUnique({ where: { id: bookId } }) : null;
  if (!book || book.userId !== currentUser.id) return buddyReadError("Book not found", 404);
  // Free accounts host one active circle at a time; Plus has no limit. Joining is never limited.
  const hosting = await canHostAnotherCircle(currentUser.id);
  if (!hosting.allowed) return hostingRefusal(hosting);

  const buddyRead = await createCircle(book, currentUser.id, { startsAt, schedule });
  return NextResponse.json({ id: buddyRead.id, inviteCode: buddyRead.inviteCode });
}
