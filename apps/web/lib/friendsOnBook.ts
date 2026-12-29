import { friendsOnBook, type FriendOnBook } from "@bookmark/shared/friendsOnBook"
import prisma from "./db"
import { notSuspendedWhere, privacyOf, privacySelect, sharedBookWhere } from "./privacy"
import { progressSelect } from "./progress"
import { copiesOfWork } from "./readerCounts"
import { mutualFollowIds } from "./recommendations"
import { staffBadgeOf, staffBadgeSelect } from "./staffBadge"

// The viewer's friends who have a book, for its page. Only shared copies are read, blocks are already out of
// mutualFollowIds, suspended readers are left out, and friendsOnBook applies each friend's shelf and review privacy.
export async function friendsWithBook(bookKey: string, viewerId: string): Promise<FriendOnBook[]> {
  const ids = await mutualFollowIds(viewerId)
  if (ids.length === 0) return []
  const copies = await prisma.book.findMany({
    where: { userId: { in: ids }, AND: [await copiesOfWork(bookKey), sharedBookWhere] },
    select: {
      userId: true, ...progressSelect, rating: true, ratingHiddenAt: true, review: true, reviewSpoiler: true, reviewPrivate: true, reviewHiddenAt: true,
      createdAt: true, startedAt: true, progressAt: true, completedAt: true,
    },
  })
  if (copies.length === 0) return []
  const users = await prisma.user.findMany({
    where: { id: { in: copies.map((c) => c.userId) }, AND: [notSuspendedWhere()] },
    select: { id: true, username: true, displayName: true, image: true, favColour: true, ...privacySelect, ...staffBadgeSelect },
  })
  const people = new Map(users.map((u) => [u.id, {
    person: { username: u.username, displayName: u.displayName, image: u.image, favColour: u.favColour, staffBadge: staffBadgeOf(u) },
    privacy: privacyOf(u),
  }]))
  return friendsOnBook(copies.map(({ createdAt, startedAt, progressAt, completedAt, ...copy }) => ({ ...copy, at: completedAt ?? progressAt ?? startedAt ?? createdAt })), people)
}
