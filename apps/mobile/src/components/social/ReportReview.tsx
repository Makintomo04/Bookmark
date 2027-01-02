import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Flag, MoreHorizontal } from "lucide-react-native";
import { REVIEW_REPORT_REASONS } from "@bookmark/shared/reviewReports";
import { Button } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { Sheet } from "@/components/ui/Sheet";
import { Text } from "@/components/ui/Text";
import { ApiError, api } from "@/lib/api";
import { useTheme } from "@/lib/theme";

const THANKS = "Thanks. The Bookmark team will take a look; nobody else can see that you reported it.";

// Report someone's review, like the reading circle's ReportComment: a quiet "Report" that opens a row of
// reasons. `bookId` is the reviewer's copy of the book, where the review lives (the web's
// ReportReviewButton). The server refuses your own review and any you can't see. `menu` keeps it behind a "…" in the
// corner of a card, which opens the reasons as a sheet.
export function ReportReview({ bookId, menu }: { bookId: string; menu?: boolean }) {
  const { colors } = useTheme();
  const [open, setOpen] = useState(false);
  const [sent, setSent] = useState(false);

  if (menu) {
    return (
      <>
        <Pressable accessibilityRole="button" accessibilityLabel={sent ? "You've reported this review" : "Report this review"} disabled={sent} onPress={() => setOpen(true)} hitSlop={4} style={({ pressed }) => [styles.menu, pressed && { backgroundColor: colors.muted }]}>
          {sent ? <Flag size={16} color={colors.mutedForeground} /> : <MoreHorizontal size={20} color={colors.mutedForeground} />}
        </Pressable>
        {open && (
          <Sheet title="Report this review" onClose={() => setOpen(false)}>
            {sent ? <Text>{THANKS}</Text> : <Reasons bookId={bookId} onSent={() => setSent(true)} />}
          </Sheet>
        )}
      </>
    );
  }
  if (sent) return <Text variant="small">{THANKS}</Text>;
  if (!open) {
    return (
      <Pressable accessibilityRole="button" accessibilityLabel="Report this review" onPress={() => setOpen(true)} hitSlop={8} style={styles.report}>
        <Text variant="muted">Report</Text>
      </Pressable>
    );
  }
  return <Reasons bookId={bookId} onSent={() => setSent(true)} onCancel={() => setOpen(false)} />;
}

function Reasons({ bookId, onSent, onCancel }: { bookId: string; onSent: () => void; onCancel?: () => void }) {
  const [sending, setSending] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const send = async (reason: string) => {
    setSending(reason);
    setError(null);
    try {
      await api.post(`/api/books/${bookId}/review-report`, { reason });
      onSent();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Couldn't send the report. Try again.");
      setSending(null);
    }
  };
  return (
    <View style={{ gap: 8 }}>
      <Text variant="label">What's wrong with it?</Text>
      <View style={styles.reasons}>
        {REVIEW_REPORT_REASONS.map((reason) => <Chip key={reason} label={sending === reason ? "Sending…" : reason} selected={false} disabled={!!sending} onPress={() => send(reason)} />)}
      </View>
      {error && <Text variant="small">{error}</Text>}
      {onCancel && <View style={styles.start}><Button title="Cancel" variant="ghost" disabled={!!sending} onPress={onCancel} /></View>}
    </View>
  );
}

const styles = StyleSheet.create({
  start: { alignSelf: "flex-start" },
  report: { alignSelf: "flex-start", minHeight: 36, justifyContent: "center" },
  menu: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center" },
  reasons: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
});
