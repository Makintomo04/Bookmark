import { useState, type ReactNode } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Pencil } from "lucide-react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { WALL } from "@bookmark/shared/heldPlace";
import { Board } from "@/components/auth/ShelfRow";
import { BackButton, GUTTER, Stage, useStageSize } from "@/components/auth/Stage";
import { StandingBook, type Standing } from "@/components/books/StandingBook";
import { HANGING_WIDTH, HangingRibbon } from "@/components/ui/Ribbon";
import { Text } from "@/components/ui/Text";
import { stage, useTheme } from "@/lib/theme";

const SLIP = 58;
const RIBBON = 56;
const RIBBON_IN = 14;

// The account as the shelf a book lands on: rose above, with the book standing on the sheet's edge and a slip of
// paper showing out of the top of it, and what to do on the dark sheet below. For saving a place, and for an
// invite (Invited.tsx).
export function SaveSheet({ book, slip, onBack, closes = false, title, lede, children }: {
  // Null for someone between books: a few from the wall stand in.
  book: Standing | null;
  slip?: { title: string; note: string; onPress?: () => void };
  onBack: () => void;
  // The way out is a close rather than a step back.
  closes?: boolean;
  title: string;
  lede: string;
  children: ReactNode;
}) {
  const { colors, fonts } = useTheme();
  const insets = useSafeAreaInsets();
  const { width, short } = useStageSize();
  // The rose part takes whatever the sheet leaves, and the book fits in that.
  const [room, setRoom] = useState(0);
  const height = Math.max(120, Math.min(264, room - insets.top - 14 - (slip ? SLIP : 0)));
  const cover = Math.round(height / 1.5);
  const left = Math.min(width * 0.66 - cover / 2, width - GUTTER - cover);
  const ribbon = left + cover - RIBBON_IN - HANGING_WIDTH;

  return (
    <Stage rose edgeToEdge>
      <View style={[styles.rose, { minHeight: insets.top + (short ? 200 : 240) }]} onLayout={(e) => setRoom(e.nativeEvent.layout.height)}>
        <BackButton colour={stage.ink} close={closes} label={closes ? "Close" : "Back"} onPress={onBack} style={{ marginTop: insets.top + 8, marginLeft: GUTTER - 11 }} />
        {room > 0 && (book ? (
          <View style={[styles.stand, { left, width: cover }]}>
            {slip && <Slip {...slip} />}
            <StandingBook book={book} height={height} ground="rose" />
          </View>
        ) : (
          <View aria-hidden style={[styles.stand, styles.few]}>
            {[2, 0, 3].map((n, i) => <StandingBook key={n} book={WALL[n]} height={height * [0.74, 0.9, 0.8][i]} ground="rose" />)}
          </View>
        ))}
      </View>
      <View style={{ backgroundColor: colors.background }}>
        <Board />
        <HangingRibbon length={RIBBON} drop={350} style={[styles.ribbon, { left: ribbon }]} />
        <View style={[styles.sheet, { paddingBottom: insets.bottom + 10 }]}>
          {/* Kept clear of the ribbon, however far the title wraps. */}
          <Text variant="poster" accessibilityRole="header" maxFontSizeMultiplier={1.3} style={[{ maxWidth: ribbon - GUTTER - 8, fontFamily: fonts.poster }, short && styles.titleShort]}>{title}</Text>
          <Text style={{ color: colors.mutedForeground, lineHeight: 23 }}>{lede}</Text>
          <View style={styles.actions}>{children}</View>
        </View>
      </View>
      {/* The sheet's ground carries on under a home indicator or a bounce. */}
      <View style={[styles.under, { backgroundColor: colors.background }]} />
    </Stage>
  );
}

function Slip({ title, note, onPress }: { title: string; note: string; onPress?: () => void }) {
  const { fonts } = useTheme();
  const body = (
    <>
      <View style={styles.slipLine}>
        <Text numberOfLines={1} maxFontSizeMultiplier={1.15} style={{ color: stage.ink, fontFamily: fonts.poster, fontSize: 16, lineHeight: 21, letterSpacing: -0.3, flexShrink: 1, fontVariant: ["lining-nums"] }}>{title}</Text>
        {onPress && <Pencil size={13} color={stage.roseMuted} />}
      </View>
      <Text numberOfLines={1} maxFontSizeMultiplier={1.15} style={{ color: stage.roseMuted, fontSize: 13, lineHeight: 17 }}>{note}</Text>
    </>
  );
  return onPress ? (
    <Pressable accessibilityRole="button" accessibilityLabel={`${title}. ${note}. Change it`} onPress={onPress} style={styles.slip}>{body}</Pressable>
  ) : (
    <View accessible style={styles.slip}>{body}</View>
  );
}

const styles = StyleSheet.create({
  rose: { flexGrow: 1 },
  stand: { position: "absolute", bottom: 0 },
  few: { right: -18, flexDirection: "row", alignItems: "flex-end", gap: 8 },
  // Tucked behind the cover, a little wider than looks tidy, so the words fit.
  slip: { alignSelf: "center", minWidth: "92%", maxWidth: "118%", height: SLIP + 8, marginBottom: -8, paddingHorizontal: 12, paddingTop: 9, backgroundColor: stage.paper, borderTopLeftRadius: 4, borderTopRightRadius: 4 },
  slipLine: { flexDirection: "row", alignItems: "center", gap: 6 },
  ribbon: { position: "absolute", top: 0, zIndex: 1 },
  sheet: { paddingHorizontal: GUTTER, paddingTop: 26, gap: 8 },
  titleShort: { fontSize: 27, lineHeight: 32 },
  actions: { gap: 10, marginTop: 12 },
  under: { position: "absolute", left: 0, right: 0, top: "100%", height: 400 },
});
