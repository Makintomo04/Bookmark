import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { router } from "expo-router";
import { EyeOff, Plus } from "lucide-react-native";
import { readerName } from "@bookmark/shared/profile";
import { BookCover } from "@/components/books/BookCover";
import { StarRating } from "@/components/books/StarRating";
import { TintTile } from "@/components/books/TintTile";
import { Avatar } from "@/components/profile/Avatar";
import { StaffSeal } from "@/components/profile/StaffSeal";
import { ReportReview } from "@/components/social/ReportReview";
import { ReviewText } from "@/components/social/ReviewText";
import { Button } from "@/components/ui/Button";
import { Divider } from "@/components/ui/Section";
import { Text } from "@/components/ui/Text";
import { hasBookPage, openBookPage } from "@/lib/bookPage";
import { SHELF_LABELS, type Status } from "@/lib/books";
import { addBook, useOnShelf } from "@/lib/discover";
import { ACTIVITY_DID, timeAgo, type Activity } from "@/lib/social";
import { useTheme } from "@/lib/theme";

// The parts of the feed, as on the web: the newest review in its book's colours, then, with no boxes round them, each
// thing someone did with a book and a quiet list of what was only shelved. The covers are what stand off the page.

const openReader = (activity: Activity) => router.push(`/u/${activity.user.username}`);
const Seal = ({ activity, size = 16 }: { activity: Activity; size?: number }) =>
  activity.user.staffBadge ? <StaffSeal kind={activity.user.staffBadge} size={size} pressable={false} style={styles.seal} /> : null;

// Longer than this is cut, with the rest a tap away.
const LEAD_MAX = 260;

export function LeadReview({ activity }: { activity: Activity }) {
  const book = activity.book!;
  const review = book.review!;
  const [all, setAll] = useState(false);
  const copy = useOnShelf([book])(0);
  const long = review.length > LEAD_MAX;
  const words = long && !all ? `${review.slice(0, LEAD_MAX).replace(/\s+\S*$/, "")}…` : review;
  const name = readerName(activity.user);
  return (
    <TintTile book={book}>
      <LeadTop activity={activity} name={name} />
      <View style={{ gap: 12 }}>
        {book.rating ? <StarRating value={book.rating} size={24} /> : null}
        {book.reviewSpoiler ? <View style={styles.inline}><EyeOff size={16} color="#ffffff" /><Text variant="muted">Contains spoilers</Text></View> : null}
        <Text variant={review.length <= 130 ? "section" : "lead"}>{"“"}{words}{"”"}</Text>
        {long && <Text variant="label" accessibilityRole="button" onPress={() => setAll(!all)} style={styles.rest}>{all ? "Show less" : "Read the rest"}</Text>}
      </View>
      <View style={styles.start}>
        {copy
          ? <Button title={SHELF_LABELS[copy.status as Status] ?? "On your shelf"} variant="outline" accessibilityLabel={`${book.title} is on your shelf. Open it.`} onPress={() => router.push(`/book/${copy.bookId}` as never)} />
          : <Button title="Want to read" variant="outline" icon={<Plus size={16} color="#ffffff" />} accessibilityLabel={`Add ${book.title} to Want to read`} onPress={() => addBook({ ...book, coverUrl: book.coverImage }, "NOT_STARTED")} />}
      </View>
      {book.id ? <View style={styles.corner}><ReportReview bookId={book.id} menu /></View> : null}
    </TintTile>
  );
}

// The cover and, beside it, who said it about what.
function LeadTop({ activity, name }: { activity: Activity; name: string }) {
  const { shadows } = useTheme();
  const book = activity.book!;
  return (
    <View style={styles.leadTop}>
      <Pressable accessibilityRole="link" accessibilityLabel={`${book.title} by ${book.author}`} disabled={!hasBookPage(book)} onPress={() => openBookPage(book)} style={{ boxShadow: shadows.book }}>
        <BookCover book={book} width={96} />
      </Pressable>
      <View style={{ flex: 1, gap: 12 }}>
        <Pressable accessibilityRole="link" accessibilityLabel={`${name}'s profile`} onPress={() => openReader(activity)} style={styles.leadWho}>
          <Avatar image={activity.user.image} name={activity.user.username} colour={activity.user.favColour} size={40} />
          <View style={{ flex: 1 }}>
            <Text strong numberOfLines={1}>{name}<Seal activity={activity} /></Text>
            <Text variant="small">{timeAgo(activity.createdAt)}</Text>
          </View>
        </Pressable>
        <View>
          <Text variant="muted" numberOfLines={2}>on <Text variant="label">{book.title}</Text></Text>
          <Text variant="muted" numberOfLines={1}>by {book.author}</Text>
        </View>
      </View>
    </View>
  );
}

// Someone finished, started, rated or reviewed a book. It opens the book's page, and their name their profile. A tap
// anywhere on it works, but a screen reader gets the title as the link: if all of it was one button, that would hide
// the profile, the spoiler and Report inside it.
export function ActivityCard({ activity }: { activity: Activity }) {
  const { colors } = useTheme();
  const book = activity.book!;
  const review = activity.type === "REVIEWED_BOOK" ? book.review : null;
  const name = readerName(activity.user);
  const did = ACTIVITY_DID[activity.type];
  const open = hasBookPage(book) ? () => openBookPage(book) : undefined;
  return (
    <Pressable accessible={false} focusable={false} disabled={!open} onPress={open} style={({ pressed }) => [styles.entry, pressed && { opacity: 0.8 }]}>
      <BookCover lift book={book} width={review ? 104 : 80} />
      <View style={{ flex: 1, gap: 8 }}>
        <Pressable accessibilityRole="link" accessibilityLabel={`${name}'s profile`} onPress={() => openReader(activity)} hitSlop={8} style={[styles.inline, !!review && { paddingRight: 32 }]}>
          <Avatar image={activity.user.image} name={activity.user.username} colour={activity.user.favColour} size={24} />
          <Text variant="muted" numberOfLines={review ? 2 : 1} style={{ flex: 1 }}><Text variant="label">{name}</Text><Seal activity={activity} size={14} /> {did}</Text>
        </Pressable>
        <View>
          <Text variant="lead" numberOfLines={2} accessibilityRole={open ? "link" : undefined} onPress={open}>{book.title}</Text>
          <Text variant="muted" numberOfLines={1}>{book.author}</Text>
        </View>
        {review ? <ReviewText review={review} spoiler={book.reviewSpoiler} maxChars={220} /> : null}
        <View style={[styles.inline, { flexWrap: "wrap" }]}>
          {book.rating && activity.type !== "STARTED_BOOK" ? <StarRating value={book.rating} size={16} /> : null}
          <Text variant="small" style={{ color: colors.mutedForeground }}>{timeAgo(activity.createdAt)}</Text>
        </View>
      </View>
      {review && book.id ? <View style={styles.beside}><ReportReview bookId={book.id} menu /></View> : null}
    </Pressable>
  );
}

const SHOWN = 4;

// What was only added to a shelf, or stopped: one quiet list, and only the first few of it, as someone filling a new
// shelf adds dozens.
export function ShelfChanges({ items }: { items: Activity[] }) {
  const [all, setAll] = useState(false);
  // One more is shown rather than counted.
  const shown = all || items.length <= SHOWN + 1 ? items : items.slice(0, SHOWN);
  return (
    <View style={styles.changes}>
      {shown.map((activity, i) => <Change key={activity.id} activity={activity} first={i === 0} />)}
      {shown.length < items.length && (
        <>
          <Divider style={styles.inset} />
          <Pressable accessibilityRole="button" onPress={() => setAll(true)} style={styles.more}><Text variant="label">Show {items.length - shown.length} more</Text></Pressable>
        </>
      )}
    </View>
  );
}

function Change({ activity, first }: { activity: Activity; first: boolean }) {
  const { colors } = useTheme();
  const book = activity.book!;
  const name = readerName(activity.user);
  return (
    <>
      {!first && <Divider style={styles.inset} />}
      <Pressable
        accessibilityRole={hasBookPage(book) ? "link" : "text"}
        accessibilityLabel={`${name} ${ACTIVITY_DID[activity.type]} ${book.title}, ${timeAgo(activity.createdAt)}`}
        disabled={!hasBookPage(book)}
        onPress={() => openBookPage(book)}
        style={({ pressed }) => [styles.change, pressed && { backgroundColor: colors.muted }]}
      >
        <BookCover lift book={book} width={32} />
        <Text variant="muted" numberOfLines={2} style={{ flex: 1 }}>
          <Text variant="label" onPress={() => openReader(activity)}>{name}</Text> {ACTIVITY_DID[activity.type]} <Text variant="muted" style={{ color: colors.foreground }}>{book.title}</Text>
        </Text>
        <Text variant="small">{timeAgo(activity.createdAt)}</Text>
      </Pressable>
    </>
  );
}

const styles = StyleSheet.create({
  // Inline in a line of text, so lifted a touch to sit on its middle.
  seal: { paddingLeft: 4, transform: [{ translateY: 2 }] },
  start: { alignSelf: "flex-start" },
  rest: { textDecorationLine: "underline", paddingVertical: 4 },
  inline: { flexDirection: "row", alignItems: "center", gap: 8 },
  corner: { position: "absolute", top: 8, right: 8 },
  // Along the foot of the cover, clear of the "…" in the corner.
  leadTop: { flexDirection: "row", gap: 16, alignItems: "flex-end" },
  leadWho: { flexDirection: "row", alignItems: "center", gap: 12 },
  entry: { flexDirection: "row", alignItems: "flex-start", gap: 16 },
  // On the middle of the line that says who it is.
  beside: { position: "absolute", top: -8, right: -8 },
  // Out to the screen's edges, so a row lights up the whole way across under a finger.
  changes: { marginHorizontal: -16 },
  change: { flexDirection: "row", alignItems: "center", gap: 16, minHeight: 64, paddingVertical: 8, paddingHorizontal: 16 },
  more: { minHeight: 48, justifyContent: "center", paddingHorizontal: 16 },
  inset: { marginHorizontal: 16 },
});
