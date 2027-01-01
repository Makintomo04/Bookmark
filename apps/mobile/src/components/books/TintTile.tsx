import type { ReactNode } from "react";
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { Image } from "expo-image";
import { coverColour } from "@bookmark/shared/colour";
import { OnLayer, useTheme } from "@/lib/theme";

// A tile in its book's colours, for the one thing a screen leads with (the web's TintTile): the cover, blurred until
// only its colours are left, under enough black that white reads over any cover, a white one included (5:1). Everything
// inside is on the `tint` layer, white in either theme. With `onPress` the whole of it is one button.
export function TintTile({ book, children, style, onPress, accessibilityLabel }: {
  book: { title: string; author: string; coverImage?: string | null; cardColour?: string | null };
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  onPress?: () => void;
  accessibilityLabel?: string;
}) {
  const { radii, shadows } = useTheme();
  const base = [styles.tile, { borderRadius: radii.card, boxShadow: shadows.up, backgroundColor: book.cardColour || coverColour(book.title, book.author) }, style];
  const body = (
    <>
      <View style={styles.colours} pointerEvents="none" accessible={false} importantForAccessibility="no-hide-descendants">
        {book.coverImage ? <Image source={{ uri: book.coverImage }} style={styles.wash} contentFit="cover" blurRadius={40} accessibilityIgnoresInvertColors /> : null}
      </View>
      <View style={[StyleSheet.absoluteFill, styles.shade, { borderRadius: radii.card }]} pointerEvents="none" />
      <OnLayer value="tint">{children}</OnLayer>
    </>
  );
  if (!onPress) return <View style={base}>{body}</View>;
  return <Pressable accessibilityRole="button" accessibilityLabel={accessibilityLabel} onPress={onPress} style={({ pressed }) => [base, pressed && styles.pressed]}>{body}</Pressable>;
}

const styles = StyleSheet.create({
  tile: { overflow: "hidden", padding: 16, gap: 16 },
  colours: { position: "absolute", top: 0, right: 0, bottom: 0, left: 0, overflow: "hidden", filter: [{ saturate: 1.6 }] },
  // Past the edges, where a blur fades out.
  wash: { position: "absolute", top: -40, right: -40, bottom: -40, left: -40 },
  // The hairline is for a black cover, which would otherwise melt into a dark page.
  shade: { backgroundColor: "rgba(0,0,0,0.58)", borderWidth: StyleSheet.hairlineWidth, borderColor: "rgba(255,255,255,0.14)" },
  pressed: { transform: [{ scale: 0.99 }] },
});
