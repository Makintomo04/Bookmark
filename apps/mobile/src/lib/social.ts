import { mutate } from "swr";
import type { FeedActivity, FeedActivityType } from "@bookmark/shared/feedLayout";
import type { StaffBadgeKind } from "@bookmark/shared/staffBadge";
import { api } from "@/lib/api";

// Readers and what they do: the feed, notifications, profiles, following and blocking.

// staffBadge: their staff seal, where the server sends it (lists, comments, notifications).
export type Person = { username: string | null; displayName?: string | null; image: string | null; favColour: string | null; staffBadge?: StaffBadgeKind | null };

// A row of the feed (/api/feed), laid out by packages/shared/src/feedLayout.ts.
export interface Activity extends FeedActivity {
  user: Person & { username: string };
  // `id` is the reader's copy, for reporting a review. The keys are its page's (lib/bookPage.ts). All missing from older servers.
  book: { id?: string | null; workKey?: string | null; pageWorkId?: string | null; title: string; author: string; coverImage: string; cardColour: string | null; rating: number | null; review?: string | null; reviewSpoiler?: boolean | null } | null;
}

// What they did, with the book's title under it or after it (the web's feed/activity.ts). "Shelf", not "list": lists
// are the curated recommendation lists.
export const ACTIVITY_DID: Record<FeedActivityType, string> = {
  ADDED_BOOK: "added",
  STARTED_BOOK: "started",
  COMPLETED_BOOK: "finished",
  DNF_BOOK: "stopped reading",
  RATED_BOOK: "rated",
  REVIEWED_BOOK: "reviewed",
};

// Hermes on Android has no Intl.RelativeTimeFormat, so this spells out what its en-GB
// `numeric: "auto"` would say.
const STEPS: [string, number][] = [["year", 31_536_000], ["month", 2_592_000], ["week", 604_800], ["day", 86_400], ["hour", 3_600], ["minute", 60]];
const LAST: Record<string, string> = { year: "last year", month: "last month", week: "last week", day: "yesterday" };

// "3 hours ago", "yesterday", "just now".
export function timeAgo(iso: string) {
  const seconds = (Date.now() - new Date(iso).getTime()) / 1000;
  for (const [unit, size] of STEPS) {
    if (seconds < size) continue;
    const n = Math.floor(seconds / size);
    return n === 1 ? (LAST[unit] ?? `1 ${unit} ago`) : `${n} ${unit}s ago`;
  }
  return "just now";
}

const profilePath = (username: string) => `/api/users/${encodeURIComponent(username)}`;
// The profile screen's SWR key: ?books=preview sends what the screen shows (all they're reading, the newest of
// Finished and Want to read, the newest reviews) and the counts, not a shelf of thousands. Anything that
// refreshes a profile must use this same key.
export const profileKey = (username: string) => `${profilePath(username)}?books=preview`;

// Follow, unfollow, ask to follow (a followers-only or private profile) or withdraw the request: the
// web's FollowButton, one toggle on the server.
export async function toggleFollow(username: string) {
  const result = await api.post<{ isFollowing: boolean; requested: boolean }>(`${profilePath(username)}/follow`);
  await Promise.all([mutate(profileKey(username)), mutate("/api/feed")]);
  return result;
}

// Blocking hides the two readers from each other everywhere (feeds, circles, search) and ends any follow.
export async function setBlocked(username: string, blocked: boolean) {
  if (blocked) await api.post(`${profilePath(username)}/block`);
  else await api.delete(`${profilePath(username)}/block`);
  await Promise.all([mutate(profileKey(username)), mutate("/api/feed"), mutate("/api/buddy-reads")]);
}

export async function answerFollowRequest(username: string, action: "accept" | "decline") {
  const result = await api.post<{ accepted: boolean }>(`/api/follow-requests/from/${encodeURIComponent(username)}`, { action });
  await Promise.all([mutate("/api/notifications"), mutate("/api/follow-requests")]);
  return result;
}
