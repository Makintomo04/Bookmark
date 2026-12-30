import { useId } from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";
import { BookCover } from "@/components/books/BookCover";
import { stage, useTheme } from "@/lib/theme";

export interface Standing {
  title: string;
  author: string;
  coverUrl: string | null;
  cardColour?: string | null;
}

// A book standing up, as on a shelf: its cover at a given height, the crease of the hinge down its spine side,
// and the shadow it throws on the ground behind it.
export function StandingBook({ book, height, ground = "theme", flat = false, style }: {
  book: Standing;
  height: number;
  // The theme's own background, or the rose.
  ground?: "theme" | "rose";
  // No shadow or rounded edge of its own, when something else is drawn against it (its pages).
  flat?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const { scheme } = useTheme();
  const width = Math.round(height / 1.5);
  const hinge = `hinge${useId().replace(/\W/g, "")}`;
  return (
    <View style={[{ width, height: width * 1.5 }, !flat && [styles.corners, ground === "rose" ? styles.onRose : scheme === "light" ? styles.onPaper : styles.onInk], style]}>
      <BookCover
        book={{ title: book.title, author: book.author, coverImage: book.coverUrl, cardColour: book.cardColour }}
        width={width}
        style={flat ? styles.flat : styles.corners}
      />
      <Svg style={[StyleSheet.absoluteFill, styles.through]} width="100%" height="100%">
        <Defs>
          <LinearGradient id={hinge} x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0" stopColor={stage.paper} stopOpacity={0.16} />
            <Stop offset="0.014" stopColor={stage.paper} stopOpacity={0} />
            <Stop offset="0.046" stopColor="#000000" stopOpacity={0.26} />
            <Stop offset="0.06" stopColor={stage.paper} stopOpacity={0.09} />
            <Stop offset="0.09" stopColor={stage.paper} stopOpacity={0} />
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill={`url(#${hinge})`} />
      </Svg>
    </View>
  );
}

const corners = { borderTopLeftRadius: 2, borderBottomLeftRadius: 2, borderTopRightRadius: 5, borderBottomRightRadius: 5 };
const styles = StyleSheet.create({
  corners,
  flat: { borderTopLeftRadius: 2, borderBottomLeftRadius: 2, borderTopRightRadius: 0, borderBottomRightRadius: 0 },
  onInk: { boxShadow: "0px 14px 30px rgba(0, 0, 0, 0.38)" },
  onPaper: { boxShadow: "0px 10px 22px rgba(20, 26, 34, 0.2)" },
  onRose: { boxShadow: "0px 16px 32px rgba(99, 48, 57, 0.38)" },
  through: { pointerEvents: "none" },
});
