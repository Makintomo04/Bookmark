import type { ReactNode } from "react";
import { Pressable, ScrollView, StyleSheet, View, useWindowDimensions, type StyleProp, type ViewStyle } from "react-native";
import { StatusBar } from "expo-status-bar";
import { useIsFocused } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ArrowLeft, X } from "lucide-react-native";
import { stage, useTheme } from "@/lib/theme";

// The staged screens on the way in: one thing to look at, one thing to do, on the dark ground or the rose one.
// Everything fits a phone without scrolling; it scrolls when it has to (a small phone, large text).

export const GUTTER = 24;
// Past this the design stops growing (a tablet, the web build).
const WIDEST = 560;

// How much room there is to lay things out in, for sizing the books.
export function useStageSize() {
  const { width, height } = useWindowDimensions();
  return { width: Math.min(width, WIDEST), height: Math.min(height, 940), short: height < 700 };
}

export function Stage({ children, rose = false, edgeToEdge = false, style }: {
  children: ReactNode;
  rose?: boolean;
  // Lays itself out to the screen's edges, safe area included.
  edgeToEdge?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.fill, { backgroundColor: rose ? stage.rose : colors.background }]}>
      {rose && <StageStatusBar style="dark" />}
      <ScrollView bounces={false} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.grow}>
        <View style={[styles.page, !edgeToEdge && { paddingHorizontal: GUTTER, paddingTop: insets.top + 8, paddingBottom: insets.bottom + 20 }, style]}>{children}</View>
      </ScrollView>
    </View>
  );
}

// The clock and battery over the rose or over covers, whatever the theme, while the screen is the one in front.
export function StageStatusBar({ style }: { style: "dark" | "light" }) {
  return useIsFocused() ? <StatusBar style={style} /> : null;
}

export function BackButton({ onPress, label = "Back", close = false, colour, style }: { onPress: () => void; label?: string; close?: boolean; colour?: string; style?: StyleProp<ViewStyle> }) {
  const { colors } = useTheme();
  const Icon = close ? X : ArrowLeft;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={({ pressed }) => [styles.back, pressed && { opacity: 0.6 }, style]}>
      <Icon size={23} color={colour ?? colors.foreground} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  grow: { flexGrow: 1 },
  page: { flexGrow: 1, width: "100%", maxWidth: WIDEST, alignSelf: "center" },
  // A 44pt target whose arrow lines up with the text under it.
  back: { width: 44, height: 44, marginLeft: -11, alignItems: "center", justifyContent: "center" },
});
