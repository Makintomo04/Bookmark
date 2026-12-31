import { booksReadCount } from "@/lib/readerTier";
import { findUserByUsername } from "@/lib/userLookup";
import getCurrentUser from "@/app/actions/getCurrentUser";
import prisma from "@/lib/db";
import { NextResponse } from "next/server";
import { staffBadgeOf, staffBadgeSelect, type StaffBadgeKind } from "@/lib/staffBadge";
import { blockedUserIds, canView, type PrivacySettings, type Relation } from "@/lib/privacy";
import { inviteFaces } from "@/lib/clubs";
import { isSuspended } from "@/lib/suspension";

export type FollowListKind = "followers" | "following";

export interface FollowListUser {
  username: string;
  displayName: string | null;
  image: string | null;
  favColour: string | null;
  bio: string | null;
  isFollowing: boolean;
  isSelf: boolean;
  _count?: { books?: number };
  staffBadge: StaffBadgeKind | null;
}

export const FOLLOW_PAGE_SIZE = 30;

export type FollowFace = Pick<FollowListUser, "username" | "image" | "favColour">;
export type FollowFaces = Record<FollowListKind, FollowFace[]>;

// How many faces stand beside each count on a profile, and how many of the newest are read to find them.
const FOLLOW_FACES = 4;
const FACES_READ = 16;

const faceSelect = { id: true, username: true, image: true, favColour: true, profileVisibility: true, suspendedAt: true, suspendedUntil: true };

// The newest few of a profile's followers and of who they follow, for the faces beside its counts. Hidden with the
// counts, and from their reader too when they've turned those off. On your own profile that's anyone; on someone
// else's it's the rule every row of faces follows (lib/clubs.ts inviteFaces): public profiles only, never someone the
// viewer has blocked or is blocked by, or who is suspended. The counts still count everyone.
export async function followFaces({ userId, relation, privacy }: { userId: string; relation: Relation; privacy: PrivacySettings }, viewerId: string | null | undefined): Promise<FollowFaces | null> {
  if (privacy.hideFollowCounts || !canView(relation, privacy, "followCounts")) return null;
  const newest = { orderBy: [{ createdAt: "desc" as const }, { id: "desc" as const }], take: FACES_READ };
  const [followers, following, blocked] = await Promise.all([
    prisma.follow.findMany({ where: { followingId: userId }, select: { follower: { select: faceSelect } }, ...newest }),
    prisma.follow.findMany({ where: { followerId: userId }, select: { following: { select: faceSelect } }, ...newest }),
    viewerId && !relation.isSelf ? blockedUserIds(viewerId) : [],
  ]);
  const faces = (people: (typeof followers)[number]["follower"][]): FollowFace[] => {
    const members = people.map((p) => ({ ...p, userId: p.id, suspended: isSuspended(p) }));
    const shown = relation.isSelf ? members.filter((m) => !m.suspended) : inviteFaces(members, { hostId: userId, viewerId, blocked: new Set(blocked) });
    return shown.slice(0, FOLLOW_FACES).map(({ username, image, favColour }) => ({ username: username ?? "", image, favColour }));
  };
  return { followers: faces(followers.map((f) => f.follower)), following: faces(following.map((f) => f.following)) };
}

const userSelect = { id: true, username: true, displayName: true, image: true, favColour: true, bio: true, ...booksReadCount, ...staffBadgeSelect };

// Public, like the profile it belongs to. The viewer only changes the isFollowing/isSelf flags.
// Pages are newest-first and keyed by the Follow row id so a follow landing mid-scroll doesn't shift pages.
export async function getFollowList(req: Request, username: string, kind: FollowListKind) {
  const profileUser = await findUserByUsername(username, { id: true });
  if (!profileUser) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  const cursor = new URL(req.url).searchParams.get("cursor");
  const rows = await prisma.follow.findMany({
    where: kind === "followers" ? { followingId: profileUser.id } : { followerId: profileUser.id },
    select: {
      id: true,
      follower: kind === "followers" ? { select: userSelect } : false,
      following: kind === "following" ? { select: userSelect } : false,
    },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: FOLLOW_PAGE_SIZE + 1,
    ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
  });

  const hasMore = rows.length > FOLLOW_PAGE_SIZE;
  const page = rows.slice(0, FOLLOW_PAGE_SIZE);
  const people = page.map((row) => (kind === "followers" ? row.follower : row.following)!);

  const currentUser = await getCurrentUser();
  const viewerFollows = currentUser
    ? await prisma.follow.findMany({
        where: { followerId: currentUser.id, followingId: { in: people.map((p) => p.id) } },
        select: { followingId: true },
      })
    : [];
  const followingIds = new Set(viewerFollows.map((f) => f.followingId));

  // The role fields become the staff seal and go no further.
  const users: FollowListUser[] = people.map(({ id, username, role, isStaff, hideStaffBadge, ...rest }) => ({
    ...rest,
    staffBadge: staffBadgeOf({ role, isStaff, hideStaffBadge }),
    username: username ?? "",
    isFollowing: followingIds.has(id),
    isSelf: currentUser?.id === id,
  }));

  return NextResponse.json({
    users,
    nextCursor: hasMore ? page[page.length - 1].id : null,
  });
}
