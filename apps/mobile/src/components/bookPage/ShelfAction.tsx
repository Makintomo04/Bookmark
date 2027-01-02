import { Pressable, StyleSheet, View } from "react-native";
import { router } from "expo-router";
import { ChevronDown } from "lucide-react-native";
import { formatPosition, progressWhole } from "@bookmark/shared/progress";
import { StarRating } from "@/components/books/StarRating";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Text } from "@/components/ui/Text";
import { SHELF_LABELS, formatDay, useBook, type Status } from "@/lib/books";
import { paceText } from "@/lib/pace";
import type { ShelfCopy } from "@/lib/discover";
import { useTheme } from "@/lib/theme";

// The one thing to do on a book's page, so the one in red. Not started: a split button, Want to read (or Start reading once it's
// there) with the other shelves behind the chevron. Started: where the reader is, and Update, which opens their copy.
export function ShelfAction({ copy, busy, onMain, onChoose }: { copy: ShelfCopy; busy: boolean; onMain: () => void; onChoose: () => void }) {
  if (!copy) return <SplitButton title="Want to read" busy={busy} onMain={onMain} onChoose={onChoose} />;
  if (copy.status === "NOT_STARTED") {
    return (
      <View style={{ gap: 8 }}>
        <SplitButton title="Start reading" busy={busy} onMain={onMain} onChoose={onChoose} />
        <Text variant="muted" style={{ textAlign: "center" }}>On your Want to read shelf</Text>
      </View>
    );
  }
  return <CopyCard copyId={copy.bookId} status={copy.status as Status} />;
}

function SplitButton({ title, busy, onMain, onChoose }: { title: string; busy: boolean; onMain: () => void; onChoose: () => void }) {
  const { colors, fonts, shadows } = useTheme();
  const fill = (pressed: boolean) => ({ backgroundColor: pressed ? colors.brandFillPressed : colors.brandFill, opacity: busy ? 0.6 : 1 });
  return (
    <View style={[styles.split, { boxShadow: shadows.button }]}>
      <Pressable accessibilityRole="button" accessibilityLabel={title} accessibilityState={{ disabled: busy, busy }} disabled={busy} onPress={onMain} style={({ pressed }) => [styles.main, fill(pressed)]}>
        <Text style={{ color: colors.onBrand, fontFamily: fonts.sansMedium }}>{busy ? "Saving…" : title}</Text>
      </Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel="Choose another shelf" disabled={busy} onPress={onChoose} style={({ pressed }) => [styles.chevron, fill(pressed)]}>
        <ChevronDown size={20} color={colors.onBrand} />
      </Pressable>
    </View>
  );
}

// Where the reader's copy stands: their place while reading, their rating once finished.
function CopyCard({ copyId, status }: { copyId: string; status: Status }) {
  const { colors, on, radii, shadows } = useTheme();
  const { data: book } = useBook(copyId);
  const going = status === "STARTED" || status === "PAUSED";
  const percent = book ? progressWhole(book) : 0;
  const pace = book ? paceText(book) : "";
  const heading = going ? `${percent}%` : SHELF_LABELS[status] ?? "On your shelf";
  const under = !book ? ""
    : status === "STARTED" ? formatPosition(book, { percent: false })
    : status === "PAUSED" ? "Paused"
    : status === "COMPLETED" ? (book.completedAt ? formatDay(book.completedAt) : "")
    : status === "DNF" ? (book.stoppedAt ? `Stopped ${formatDay(book.stoppedAt)}` : "")
    : "Only you can see this";
  const action = going ? "Update" : status === "COMPLETED" ? (book && !book.rating ? "Rate it" : "Edit") : "Open";

  return (
    <Card style={styles.card}>
      <View style={styles.cardRow}>
        <View style={{ flex: 1 }}>
          <Text variant={going ? "display" : "lead"} accessibilityLabel={going ? `You're at ${percent}%` : heading} style={{ fontVariant: ["tabular-nums"] }}>{going && !book ? " " : heading}</Text>
          {under ? <Text variant="muted">{under}</Text> : null}
        </View>
        <Button
          title={action}
          variant="inverse"
          accessibilityLabel={going ? "Update your progress" : `${action}: your copy`}
          onPress={() => router.push(`/book/${copyId}`)}
          style={{ borderRadius: radii.pill, paddingHorizontal: 24 }}
        />
      </View>
      {going && (
        <View style={[styles.track, { backgroundColor: on.card.well, boxShadow: shadows.well }]}>
          <View style={[styles.fill, { width: `${percent}%`, backgroundColor: colors.brand }]} />
        </View>
      )}
      {status === "COMPLETED" && book?.rating ? <StarRating value={book.rating} size={20} label="Your rating" /> : null}
      {pace ? <Text variant="muted">{pace}</Text> : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  split: { flexDirection: "row", height: 48, borderRadius: 999 },
  // As much room on the left as the chevron takes on the right, so the words sit in the middle of the button.
  main: { flex: 1, alignItems: "center", justifyContent: "center", paddingLeft: 52, borderTopLeftRadius: 999, borderBottomLeftRadius: 999 },
  chevron: { width: 52, alignItems: "center", justifyContent: "center", borderLeftWidth: 1, borderLeftColor: "rgba(255,255,255,0.25)", borderTopRightRadius: 999, borderBottomRightRadius: 999 },
  card: { gap: 16 },
  cardRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  track: { height: 8, borderRadius: 4, overflow: "hidden" },
  fill: { height: 8, borderRadius: 4 },
});
