import { useId } from "react";
import { StyleSheet, View, useWindowDimensions } from "react-native";
import { Image } from "expo-image";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";
import { coverColour } from "@bookmark/shared/colour";
import { useTheme } from "@/lib/theme";

const HEIGHT = 440;
// The screen's own gutter, and the widest its content gets (ui/Screen).
const GUTTER = 16;
const CONTENT = 560;

// Light from the book a page is about, behind its top (the web's ProfileGlow): its cover with only the colours left,
// under enough of the page that the words on it read over any cover, and gone by the time the reading starts. Goes
// first in what it's behind. A book with no cover gives the colour it's drawn in instead. It comes up out of the page at the top too, so it has no edge under the header.
export function BookGlow({ book }: { book: { title: string; author: string; coverUrl: string | null } }) {
  const { colors, scheme } = useTheme();
  const { width } = useWindowDimensions();
  const id = `glow${useId().replace(/[^a-z0-9]/gi, "")}`;
  const side = -(Math.max(0, width - CONTENT) / 2 + GUTTER);
  const veil = scheme === "dark" ? 0.66 : 0.76;
  return (
    <View pointerEvents="none" accessible={false} importantForAccessibility="no-hide-descendants" style={[styles.glow, { left: side, right: side, backgroundColor: book.coverUrl ? undefined : coverColour(book.title, book.author) }]}>
      {book.coverUrl ? <Image source={{ uri: book.coverUrl }} style={styles.wash} contentFit="cover" blurRadius={60} transition={300} accessibilityIgnoresInvertColors /> : null}
      <Svg style={StyleSheet.absoluteFill} width="100%" height="100%">
        <Defs>
          <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={colors.background} stopOpacity={1} />
            <Stop offset="0.28" stopColor={colors.background} stopOpacity={veil} />
            <Stop offset="0.5" stopColor={colors.background} stopOpacity={veil} />
            <Stop offset="1" stopColor={colors.background} stopOpacity={1} />
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill={`url(#${id})`} />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  glow: { position: "absolute", top: -8, height: HEIGHT, overflow: "hidden" },
  // Past the edges, where a blur fades out.
  wash: { position: "absolute", top: -40, right: -40, bottom: -40, left: -40 },
});
