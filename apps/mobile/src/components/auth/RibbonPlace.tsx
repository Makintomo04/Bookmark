import { useEffect, useRef, useState } from "react";
import { AccessibilityInfo, Animated, Easing, PanResponder, StyleSheet, View } from "react-native";
import Svg, { Defs, Path, Pattern, Rect } from "react-native-svg";
import { brand } from "@bookmark/shared/tokens";
import { StandingBook, type Standing } from "@/components/books/StandingBook";
import { stage } from "@/lib/theme";

const EDGE = 26;
const EDGE_INSET = 5;
const TAIL = 122;
const RIBBON = 40;
const TOUCH = 100;
// How much wider than its cover the whole thing is, with the ribbon out.
export const RIBBON_REACH = TAIL;
const NATIVE = { useNativeDriver: true } as const;

// The book from the front, with its pages showing on the right and a ribbon coming out of them where the reader
// stopped. Drag anywhere on it, up and down, or tap where you are. To a screen reader it's a slider.
export function RibbonPlace({ book, height, percent, spoken, onChange }: {
  book: Standing;
  height: number;
  percent: number;
  // The place in words, read out as the slider's value.
  spoken: string;
  // Whole percents, as the ribbon passes them.
  onChange: (percent: number) => void;
}) {
  const cover = Math.round(height / 1.5);
  const tall = cover * 1.5;
  const track = tall - EDGE_INSET * 2;
  const y = useRef(new Animated.Value((percent / 100) * track)).current;
  const out = useRef(new Animated.Value(0)).current;
  const nudge = useRef<Animated.CompositeAnimation | null>(null);
  const [dragging, setDragging] = useState(false);

  // What the drag handlers need, always as of the last render.
  const live = useRef({ track, percent, onChange });
  useEffect(() => { live.current = { track, percent, onChange }; });

  // Settles the ribbon wherever the place is, unless a finger has it: typed in, stepped by a screen reader, or
  // the book resized under it.
  useEffect(() => {
    if (dragging) return;
    Animated.spring(y, { toValue: (percent / 100) * track, speed: 18, bounciness: 4, ...NATIVE }).start();
  }, [percent, track, dragging, y]);

  // The first look: the ribbon slides out of the pages, then dips and comes back, to show which way it goes.
  useEffect(() => {
    void AccessibilityInfo.isReduceMotionEnabled().then((reduce) => {
      if (reduce) return out.setValue(1);
      Animated.timing(out, { toValue: 1, delay: 250, duration: 600, easing: Easing.out(Easing.exp), ...NATIVE }).start();
      if (live.current.percent > 0) return;
      nudge.current = Animated.sequence([
        Animated.timing(y, { toValue: live.current.track * 0.16, delay: 900, duration: 420, easing: Easing.inOut(Easing.cubic), ...NATIVE }),
        Animated.spring(y, { toValue: 0, speed: 8, bounciness: 9, ...NATIVE }),
      ]);
      nudge.current.start();
    });
    return () => nudge.current?.stop();
  }, [out, y]);

  const from = useRef(0);
  const pull = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      // The page under it may scroll on a small phone; once the ribbon's held, it stays held.
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: (e) => {
        nudge.current?.stop();
        setDragging(true);
        from.current = e.nativeEvent.locationY - EDGE_INSET;
        follow(from.current);
      },
      onPanResponderMove: (_e, gesture) => follow(from.current + gesture.dy),
      onPanResponderRelease: () => setDragging(false),
      onPanResponderTerminate: () => setDragging(false),
    }),
  ).current;
  function follow(to: number) {
    const { track: length, percent: was, onChange: tell } = live.current;
    const at = Math.max(0, Math.min(length, to));
    y.setValue(at);
    const next = Math.round((at / length) * 100);
    if (next !== was) tell(next);
  }

  return (
    <View
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel="How far through the book you are"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percent}
      aria-valuetext={spoken}
      accessibilityActions={[{ name: "increment" }, { name: "decrement" }]}
      onAccessibilityAction={(e) => onChange(Math.max(0, Math.min(100, percent + (e.nativeEvent.actionName === "increment" ? 1 : -1))))}
      style={{ width: cover + EDGE + TOUCH, height: tall }}
    >
      <View style={[styles.book, { width: cover + EDGE, height: tall }]}>
        <StandingBook book={book} height={height} ground="rose" flat />
        <View style={styles.edge}>
          <Svg width={EDGE} height={track}>
            <Defs>
              <Pattern id="page-edges" width={EDGE} height={4} patternUnits="userSpaceOnUse">
                <Rect width={EDGE} height={4} fill={stage.pageEdge} />
                <Rect y={3} width={EDGE} height={1} fill={stage.pageLine} />
              </Pattern>
            </Defs>
            <Rect width={EDGE} height={track} fill="url(#page-edges)" />
          </Svg>
          {/* The pages behind you. */}
          <Animated.View style={[styles.read, { height: track, transform: [{ translateY: Animated.subtract(y, track) }] }]} />
        </View>
      </View>
      {/* Comes out from between the pages, so it starts at the cover's edge and is clipped there. */}
      <View style={[styles.slot, { left: cover, height: tall + RIBBON }]}>
        <Animated.View style={{ transform: [{ translateY: y }, { translateX: out.interpolate({ inputRange: [0, 1], outputRange: [-TAIL, 0] }) }] }}>
          <Svg width={TAIL} height={RIBBON}>
            <Path d={`M0 0H${TAIL}L${TAIL - 17} ${RIBBON / 2}L${TAIL} ${RIBBON}H0Z`} fill={brand.DEFAULT} />
            <Path d={`M44 ${RIBBON / 2 - 4}H66M44 ${RIBBON / 2 + 4}H66`} stroke={stage.paper} strokeOpacity={0.85} strokeWidth={2} />
          </Svg>
        </Animated.View>
      </View>
      {/* Over everything, so where a finger lands is always measured from the top of the book. */}
      <View {...pull.panHandlers} style={[StyleSheet.absoluteFill, styles.grab]} />
    </View>
  );
}

const styles = StyleSheet.create({
  book: { flexDirection: "row", borderRadius: 3, boxShadow: "0px 16px 32px rgba(99, 48, 57, 0.38)" },
  edge: { width: EDGE, marginVertical: EDGE_INSET, overflow: "hidden" },
  read: { position: "absolute", left: 0, right: 0, top: 0, backgroundColor: brand.DEFAULT, opacity: 0.28 },
  slot: { position: "absolute", top: EDGE_INSET - RIBBON / 2, width: TAIL, overflow: "hidden" },
  // The web build: without this the browser scrolls or selects instead of dragging.
  grab: { cursor: "pointer", touchAction: "none", userSelect: "none" } as object,
});
