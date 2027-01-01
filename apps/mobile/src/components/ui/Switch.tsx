import { useEffect, useState } from "react";
import { AccessibilityInfo, Animated, Pressable, StyleSheet, View } from "react-native";
import { useTheme } from "@/lib/theme";

// The switch's drawing, the same as the web's: sunk into the page when off, filled when on. Toggle is this with its words.
export function SwitchTrack({ on }: { on: boolean }) {
  const { colors, shadows } = useTheme();
  const [at] = useState(() => new Animated.Value(on ? 1 : 0));
  useEffect(() => {
    let current = true;
    void AccessibilityInfo.isReduceMotionEnabled().then((reduce) => {
      if (current) Animated.timing(at, { toValue: on ? 1 : 0, duration: reduce ? 0 : 160, useNativeDriver: true }).start();
    });
    return () => { current = false; };
  }, [at, on]);
  return (
    <View style={[styles.track, on ? { backgroundColor: colors.foreground, borderColor: colors.foreground } : { backgroundColor: colors.well, borderColor: colors.input, boxShadow: shadows.well }]}>
      <Animated.View style={[styles.thumb, { backgroundColor: on ? colors.background : colors.mutedForeground, transform: [{ translateX: at.interpolate({ inputRange: [0, 1], outputRange: [0, 20] }) }] }]} />
    </View>
  );
}

// A switch on its own, beside words of the screen's own. It needs their label.
export function Switch({ value, onValueChange, disabled, accessibilityLabel, accessibilityLabelledBy }: {
  value: boolean;
  onValueChange: (value: boolean) => void;
  disabled?: boolean;
  accessibilityLabel: string;
  accessibilityLabelledBy?: string;
}) {
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityState={{ checked: value, disabled: !!disabled }}
      accessibilityLabel={accessibilityLabel}
      accessibilityLabelledBy={accessibilityLabelledBy}
      disabled={disabled}
      hitSlop={8}
      onPress={() => onValueChange(!value)}
      style={disabled && { opacity: 0.6 }}
    >
      <SwitchTrack on={value} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  track: { width: 48, height: 28, borderRadius: 14, borderWidth: 1, justifyContent: "center" },
  thumb: { width: 20, height: 20, borderRadius: 10, position: "absolute", left: 3, boxShadow: "0 1px 2px rgba(0, 0, 0, 0.3)" },
});
