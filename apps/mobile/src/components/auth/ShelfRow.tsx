import { useEffect, useRef } from "react";
import { AccessibilityInfo, Animated, Easing, Pressable, ScrollView, StyleSheet, View } from "react-native";
import type { WallBook } from "@bookmark/shared/heldPlace";
import { StandingBook, type Standing } from "@/components/books/StandingBook";
import { GUTTER } from "@/components/auth/Stage";
import { HANGING_WIDTH, HangingRibbon } from "@/components/ui/Ribbon";
import { useTheme } from "@/lib/theme";

// The board books stand on.
export function Board() {
  const { colors } = useTheme();
  return <View style={{ height: BOARD, backgroundColor: colors.muted }} />;
}
export const BOARD = 10;

// Books don't come in one size: each stands at a share of the tallest.
const HEIGHTS = [0.8, 1, 0.8, 0.93, 0.74, 0.88, 0.76, 0.97, 0.78, 0.86];

// The welcome screen's shelf, running off both edges, with the ribbon hanging out of one book. Swipe it along;
// tapping a book is a shortcut to picking it. It's scenery to a screen reader: the same books, with names, are on
// the next screen.
export function ShelfRow({ books, marked, tallest, onPick }: {
  books: (Standing | WallBook)[];
  // Which one the ribbon hangs from.
  marked: number;
  tallest: number;
  onPick: (index: number) => void;
}) {
  const rise = useRef(books.map(() => new Animated.Value(0))).current;
  useEffect(() => {
    void AccessibilityInfo.isReduceMotionEnabled().then((reduce) => {
      if (reduce) return rise.forEach((value) => value.setValue(1));
      Animated.stagger(70, rise.map((value) => Animated.timing(value, { toValue: 1, duration: 800, easing: Easing.out(Easing.exp), useNativeDriver: true }))).start();
    });
  }, [rise]);
  const ribbon = tallest < 220 ? 46 : 62;
  return (
    <View aria-hidden accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={styles.bleed}>
      <View style={[styles.board, { bottom: ribbon - BOARD }]}><Board /></View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={[styles.row, { paddingBottom: ribbon }]}>
        {books.map((book, i) => {
          const height = tallest * (i === marked ? 1 : HEIGHTS[i % HEIGHTS.length]);
          return (
            <Animated.View key={`${book.title}-${i}`} style={{ opacity: rise[i], transform: [{ translateY: rise[i].interpolate({ inputRange: [0, 1], outputRange: [50, 0] }) }] }}>
              <Pressable tabIndex={-1} onPress={() => onPick(i)}>
                <StandingBook book={book} height={height} />
              </Pressable>
              {i === marked && <HangingRibbon length={ribbon} drop={750} style={{ position: "absolute", top: "100%", left: height / 3 - HANGING_WIDTH / 2 }} />}
            </Animated.View>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  bleed: { marginHorizontal: -GUTTER },
  board: { position: "absolute", left: 0, right: 0 },
  row: { alignItems: "flex-end", gap: 8, paddingHorizontal: GUTTER, paddingTop: 24 },
});
