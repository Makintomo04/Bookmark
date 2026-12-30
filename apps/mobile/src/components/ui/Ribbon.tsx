import { useEffect, useRef } from "react";
import { AccessibilityInfo, Animated, Easing, StyleSheet, View, useWindowDimensions, type StyleProp, type ViewStyle } from "react-native";
import Svg, { Path } from "react-native-svg";
import { brand } from "@bookmark/shared/tokens";

// The Bookmark mark as a ribbon: the same shape as Logo, always the brand red, with its left edge
// carried off the side of the screen so it hangs out of the page. The web's is app/components/auth/Ribbon.tsx.
const WIDTH = 30;
const HEIGHT = 31;

// How far the ribbon hangs into the page at a given height.
export const ribbonReach = (height: number) => (WIDTH * height) / HEIGHT;

export function Ribbon({ height = 28, label, style }: {
  height?: number;
  // What it's read out as. Without one it's decoration.
  label?: string;
  style?: StyleProp<ViewStyle>;
}) {
  // A screen's width of tail reaches the edge from anywhere, even a tablet's centred column.
  const { width: tail } = useWindowDimensions();
  const scale = height / HEIGHT;
  const start = -tail / scale;
  return (
    <View
      accessible={!!label}
      accessibilityRole={label ? "image" : undefined}
      accessibilityLabel={label}
      aria-hidden={!label}
      style={[styles.ribbon, { marginLeft: -tail }, style]}
    >
      <Svg width={tail + WIDTH * scale} height={height} viewBox={`${start} 0 ${WIDTH - start} ${HEIGHT}`}>
        <Path
          d={`M25.5097 30.5354L${start} 30.5354L${start} 0.6135L25.5092 0.6135C28.7291 0.613412 30.6295 4.22392 28.8065 6.87812L24.3892 13.3096C23.4521 14.6739 23.4521 16.4745 24.3892 17.8388L28.8068 24.2708C30.6297 26.9249 28.7296 30.5353 25.5097 30.5354Z`}
          fill={brand.DEFAULT}
        />
      </Svg>
    </View>
  );
}

// The same ribbon hanging down out of a book on a shelf: straight, with a notch cut in the end.
export const HANGING_WIDTH = 34;
export function HangingRibbon({ length = 62, drop, style }: {
  length?: number;
  // How long to wait before it falls out from under the shelf, in ms. Without it, it's already there.
  drop?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const falls = drop !== undefined;
  const fall = useRef(new Animated.Value(falls ? -length : 0)).current;
  useEffect(() => {
    if (!falls) return;
    let running: Animated.CompositeAnimation | undefined;
    void AccessibilityInfo.isReduceMotionEnabled().then((reduce) => {
      if (reduce) return fall.setValue(0);
      running = Animated.timing(fall, { toValue: 0, delay: drop, duration: 700, easing: Easing.out(Easing.exp), useNativeDriver: true });
      running.start();
    });
    return () => running?.stop();
  }, [falls, drop, fall]);
  return (
    <View aria-hidden style={[styles.hanging, { height: length }, style]}>
      <Animated.View style={{ transform: [{ translateY: fall }] }}>
        <Svg width={HANGING_WIDTH} height={length}>
          <Path d={`M0 0H${HANGING_WIDTH}V${length}L${HANGING_WIDTH / 2} ${length - HANGING_WIDTH / 2}L0 ${length}Z`} fill={brand.DEFAULT} />
        </Svg>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  ribbon: { alignSelf: "flex-start" },
  hanging: { width: HANGING_WIDTH, overflow: "hidden", pointerEvents: "none" },
});
