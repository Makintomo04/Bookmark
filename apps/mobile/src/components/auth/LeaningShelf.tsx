import { StyleSheet, View } from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";
import { WALL } from "@bookmark/shared/heldPlace";
import { Board } from "@/components/auth/ShelfRow";
import { BackButton, StageStatusBar, useStageSize } from "@/components/auth/Stage";
import { StandingBook } from "@/components/books/StandingBook";
import { HangingRibbon } from "@/components/ui/Ribbon";
import { stage } from "@/lib/theme";

// The foot of a shelf leaning in over the top of the sign-in form, with the ribbon hanging down from it. The form
// under it stays a plain form. Goes first in a Screen, and covers its padding.
const BOOKS: [index: number, share: number][] = [[8, 0.24], [2, 0.29], [3, 0.25], [5, 0.27], [1, 0.22], [6, 0.26], [11, 0.24]];
const RIBBON = 54;

export function LeaningShelf() {
  const insets = useSafeAreaInsets();
  const { height, short } = useStageSize();
  return (
    <View style={{ marginTop: -24, marginHorizontal: -16, marginBottom: RIBBON - 4 }}>
      <StageStatusBar style="light" />
      <View style={[styles.window, { height: insets.top + height * (short ? 0.13 : 0.16) }]}>
        <View aria-hidden style={styles.books}>
          {BOOKS.map(([n, share]) => <StandingBook key={n} book={WALL[n]} height={height * share} />)}
        </View>
        {/* Behind the clock and the way back. */}
        <Svg style={[StyleSheet.absoluteFill, { pointerEvents: "none" }]} width="100%" height="100%">
          <Defs>
            <LinearGradient id="leaning" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={stage.ink} stopOpacity={0.85} />
              <Stop offset="0.75" stopColor={stage.ink} stopOpacity={0.1} />
            </LinearGradient>
          </Defs>
          <Rect width="100%" height="100%" fill="url(#leaning)" />
        </Svg>
        <BackButton colour={stage.paper} onPress={() => (router.canGoBack() ? router.back() : router.replace("/"))} style={[styles.back, { top: insets.top + 8 }]} />
      </View>
      <Board />
      <HangingRibbon length={RIBBON + 10} drop={300} style={styles.ribbon} />
    </View>
  );
}

const styles = StyleSheet.create({
  window: { overflow: "hidden" },
  books: { position: "absolute", bottom: 0, left: -34, flexDirection: "row", alignItems: "flex-end", gap: 8 },
  back: { position: "absolute", left: 12, marginLeft: 0, borderRadius: 22, backgroundColor: "rgba(20, 26, 34, 0.82)" },
  // From under the books, over the board.
  ribbon: { position: "absolute", bottom: -RIBBON, left: 76 },
});
