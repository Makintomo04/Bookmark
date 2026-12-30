import { Share } from "react-native";
import type { ProgressScale } from "@bookmark/shared/progress";
import type { BuddyReadSchedule, SerializedComment } from "@bookmark/shared/buddyReads";
import { api } from "@/lib/api";
import { API_URL } from "@/lib/config";
import type { StaffBadgeKind } from "@bookmark/shared/staffBadge";
import type { ClubRole } from "@bookmark/shared/clubs";

// Reading circles, as the API serves them (the web's useBuddyReads and BuddyReadView).

export type CircleStatus = "ACTIVE" | "FINISHED" | "ARCHIVED";

export type CircleSummary = {
  id: string;
  title: string;
  author: string;
  coverImage: string | null;
  cardColour: string | null;
  status: CircleStatus;
  startsAt: string;
  isHost: boolean;
  myProgress: number;
  // A club's book (BOO-49): the club it belongs to.
  club: { id: string; name: string } | null;
  members: { userId: string; username: string | null; displayName?: string | null; image: string | null; favColour: string | null; staffBadge?: StaffBadgeKind | null; progress: number }[];
};

export type Hosting = { allowed: boolean; active: number; limit: number | null; plan: "free" | "plus"; upgrade: boolean; message: string | null };

export type CircleInvite = {
  id: string;
  createdAt: string;
  inviter: { username: string | null; displayName?: string | null; image: string | null; favColour: string | null; staffBadge?: StaffBadgeKind | null };
  buddyRead: { id: string; title: string; author: string; coverImage: string | null; cardColour: string | null; inviteCode: string };
};

// What an invite link opens (GET /api/buddy-reads/join), signed in or not.
export type CircleLinkInvite = {
  buddyRead: { title: string; author: string; coverImage: string | null; cardColour: string | null };
  host: { username: string | null; displayName?: string | null; staffBadge?: StaffBadgeKind | null } | null;
  members: { username: string | null; image: string | null; favColour: string | null }[];
  memberCount?: number;
  full: boolean;
  viewer: { isMember: boolean; buddyReadId: string | null; removed: boolean; removedMessage: string | null };
  clubInviteCode?: string | null;
};

export type CircleList = { buddyReads: CircleSummary[]; hosting: Hosting | null; invites: CircleInvite[] };

export type CircleMember = {
  userId: string;
  username: string | null;
  displayName?: string | null;
  image: string | null;
  favColour: string | null;
  staffBadge?: StaffBadgeKind | null;
  booksRead: number;
  progress: number;
  isHost: boolean;
  isYou: boolean;
  // Whether the viewer can remove them (worked out on the server, lib/buddyReadsServer.ts).
  removable?: boolean;
  joinedAt: string;
  finishedAt: string | null;
  // In a club's book: their role in the club.
  clubRole?: ClubRole | null;
};

export type CircleView = {
  buddyRead: {
    id: string;
    title: string;
    author: string;
    coverImage: string | null;
    cardColour: string | null;
    pages: number;
    startsAt: string;
    status: CircleStatus;
    schedule: BuddyReadSchedule | null;
    hostId: string;
    inviteCode: string;
  };
  // A club's book: the club, and its link (null once the club is archived). New readers join through it.
  club: { id: string; name: string; inviteCode: string | null } | null;
  // canManage: the host, or in a club's circle the club's host or a co-host (the schedule, finishing it).
  // canModerate: deleting comments and removing readers, which a club's host and co-hosts keep once it's archived.
  // clubMuted: the club's host or a co-host muted them (BOO-79), so they read along without commenting.
  // lengthNeeded: their place, when they've yet to say how long their copy is, so it doesn't count here yet.
  viewer: { userId: string; progress: number; lengthNeeded?: ProgressScale | null; isHost: boolean; canManage: boolean; canModerate?: boolean; bookId: string; muted: boolean; clubMuted?: boolean };
  // How many readers it takes: a club's book takes the club's size.
  memberCap?: number;
  members: CircleMember[];
  comments: SerializedComment[];
};

export const inviteUrl = (code: string) => `${API_URL}/circles/join/${code}`;

// A friend, as /api/friends lists them: a reader you follow who follows you back.
export type Friend = { username: string | null; image: string | null; favColour: string | null; staffBadge?: StaffBadgeKind | null };

// Invite a reader by username (the web's invite box and friends picker): lands in their notifications if
// their settings allow it; the server says why not otherwise.
export function inviteToCircle(circleId: string, username: string) {
  return api.post<{ invited: boolean }>(`/api/buddy-reads/${circleId}/invite`, { username });
}

// The phone's share sheet with the invite link (the web's InvitePanel on phones).
export function shareInvite(code: string, title: string) {
  const url = inviteUrl(code);
  return Share.share({ message: `Read ${title} with me on Bookmark: ${url}`, url }).catch(() => {});
}
