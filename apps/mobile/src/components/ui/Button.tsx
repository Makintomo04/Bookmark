import type { ReactNode } from "react";
import { ActivityIndicator, Pressable, StyleSheet, View, type PressableProps } from "react-native";
import { stage, useTheme } from "@/lib/theme";
import { Text } from "./Text";

// The web's button variants. `primary` is the brand fill with white text, kept for the one action a screen
// is for (sign in, save); `inverse` is the light fill the web gives a page's main action that isn't a
// commitment (Start a reading circle, Follow, Join); `secondary` the quiet muted fill (Show more); `outline`
// sits beside the others; `ghost` is a text link. `ink` is `inverse` on the rose ground, the same in both themes.
type Variant = "primary" | "inverse" | "ink" | "secondary" | "outline" | "ghost";

interface ButtonProps extends Omit<PressableProps, "children"> {
  // Short enough for one line on a phone 360 wide: about 28 characters, fewer beside an icon or inside a card.
  // What needs explaining goes in the text above. It still wraps, not cuts off, for a reader with large text.
  title: string;
  variant?: Variant;
  // `sm` is the compact pill for actions beside a heading or in a row (+ Add, Follow); it keeps a 44pt target.
  // `lg` is for the screens on the way in, where there's little else to press.
  size?: "md" | "sm" | "lg";
  loading?: boolean;
  icon?: ReactNode;
}

export function Button({ title, variant = "primary", size = "md", loading = false, disabled, icon, style, ...props }: ButtonProps) {
  const { colors, radii, fonts } = useTheme();
  const inactive = disabled || loading;
  const textColor =
    variant === "primary" ? colors.onBrand
    : variant === "ink" ? stage.paper
    : variant === "inverse" ? colors.background
    : variant === "ghost" ? colors.brandText
    : colors.foreground;
  const small = size === "sm";
  const large = size === "lg";

  return (
    <Pressable
      accessibilityRole="button"
      // Android builds the description from the label and "busy". With no label, React Native never clears
      // "busy" once loading ends, so TalkBack and the accessibility tree say "busy" for good. A caller's
      // own label (in props) still wins.
      accessibilityLabel={title}
      accessibilityState={{ disabled: !!inactive, busy: loading }}
      disabled={inactive}
      hitSlop={small ? 6 : undefined}
      style={(state) => [
        styles.base,
        small ? styles.small : large ? styles.large : { borderRadius: radii.md },
        variant === "primary" && { backgroundColor: state.pressed ? colors.brandFillPressed : colors.brandFill },
        variant === "inverse" && { backgroundColor: colors.foreground, opacity: state.pressed ? 0.85 : 1 },
        variant === "ink" && { backgroundColor: stage.ink, opacity: state.pressed ? 0.85 : 1 },
        variant === "secondary" && { backgroundColor: state.pressed ? colors.border : colors.muted },
        variant === "outline" && { borderWidth: 1, borderColor: colors.input, backgroundColor: state.pressed ? colors.muted : "transparent" },
        variant === "ghost" && { minHeight: 36, paddingHorizontal: 4 },
        inactive && { opacity: 0.6 },
        typeof style === "function" ? style(state) : style,
      ]}
      {...props}
    >
      <View style={styles.row}>
        {loading ? <ActivityIndicator color={textColor} /> : icon}
        <Text style={{ color: textColor, fontFamily: large ? fonts.sansSemibold : fonts.sansMedium, fontSize: small ? 14 : large ? 16 : 15, lineHeight: large ? 22 : 20, textAlign: "center" }}>{title}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: { minHeight: 44, paddingHorizontal: 16, alignItems: "center", justifyContent: "center" },
  small: { minHeight: 34, paddingHorizontal: 14, borderRadius: 999 },
  large: { minHeight: 52, borderRadius: 12 },
  row: { flexDirection: "row", alignItems: "center", gap: 6 },
});
