import { useEffect } from "react";
import useSWR from "swr";
import { readerName } from "@bookmark/shared/profile";
import { SaveSheet } from "@/components/auth/SaveSheet";
import { WaysIn } from "@/components/auth/WaysIn";
import type { Standing } from "@/components/books/StandingBook";
import { ApiError } from "@/lib/api";
import type { CircleLinkInvite } from "@/lib/circles";
import type { ClubInvite } from "@/lib/clubs";

// The first screen for someone who opened an invite before they have an account: who asked them, and to what. Once
// they're in, app/(app)/_layout.tsx takes them to it. Until it loads, or with no signal, it says what it knows.
export function Invited({ kind, code, onGone, onClose }: { kind: "circle" | "club"; code: string; onGone: () => void; onClose: () => void }) {
  const { data, error } = useSWR<CircleLinkInvite | ClubInvite>(`${kind === "club" ? "/api/clubs/join" : "/api/buddy-reads/join"}?code=${encodeURIComponent(code)}`);
  const gone = error instanceof ApiError && (error.status === 404 || error.status === 400);
  useEffect(() => { if (gone) onGone(); }, [gone, onGone]);
  if (gone) return null;
  const { book, slip, title, lede } = wordsFor(data);
  return <SaveSheet book={book} slip={slip} onBack={onClose} closes title={title} lede={lede}><WaysIn /></SaveSheet>;
}

type Words = { book: Standing | null; slip?: { title: string; note: string }; title: string; lede: string };

function wordsFor(data: CircleLinkInvite | ClubInvite | undefined): Words {
  if (!data) return { book: null, title: "You’re invited", lede: "Make a free account and we’ll take you straight there." };
  const name = data.host && readerName(data.host);
  const invited = `${name || "A friend"} invited you`;
  const readers = data.memberCount ?? data.members.length;
  const soFar = readers === 1 ? "1 reader so far" : `${readers} readers so far`;
  if ("club" in data) {
    const at = data.current ?? data.next;
    return {
      book: at && { title: at.title, author: at.author, coverUrl: at.coverImage, cardColour: at.cardColour },
      slip: { title: invited, note: soFar },
      title: `Join ${data.club.name}`,
      lede: data.full ? "The club is full right now, but you can still make a free account." : "Make a free account and you’ll go straight to the club.",
    };
  }
  const { title, author, coverImage, cardColour } = data.buddyRead;
  return {
    book: { title, author, coverUrl: coverImage, cardColour },
    slip: { title: invited, note: soFar },
    title: `Read it with ${name || "a friend"}`,
    lede: data.full ? "The circle is full right now, but you can still make a free account." : "Make a free account to join. What people say about later pages stays locked until you get there.",
  };
}
