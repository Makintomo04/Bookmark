import type { ReactNode } from "react";
import { ActivityIndicator, Pressable, StyleSheet, View, type PressableProps } from "react-native";
import { stage, useTheme } from "@/lib/theme";
import { Text } from "./Text";

// The web's button variants. `primary` is the brand fill with white text, kept for the one action a screen
// is for (sign in, save); `inverse` is the light fill the web gives a page's main action that isn't a
// commitment (Start a reading circle, Follow, Join); `secondary` the quiet muted fill (Show more); `outline`
// sits beside the others; `link` is red words, for going somewhere or seeing more; `ghost` is the quiet way out or the
// seldom-used (Cancel, Keep it, Report), in the page's own text so it never competes with the action beside it. `ink` is `inverse` on the rose ground, the same in both themes.
type Variant = "primary" | "inverse" | "ink" | "secondary" | "outline" | "link" | "ghost";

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
  const { colors, radii, fonts, shadows } = useTheme();
  const inactive = disabled || loading;
  const textColor =
    variant === "primary" ? colors.onBrand
    : variant === "ink" ? stage.paper
    : variant === "inverse" ? colors.background
    : variant === "link" ? colors.brandText
    : colors.foreground;
  const small = size === "sm";
  const large = size === "lg";
  // The filled ones stand off the page. The rose ground has no dark, so its ink button keeps the light one's shadow.
  const filled = variant === "primary" || variant === "inverse" || variant === "ink";

  return (
    <Pressable
      accessibilityRole="button"
      // Android builds the description from the label and "busy". With no label, React Native never clears
      // "busy" once loading ends, so TalkBack and the accessibility tree say "busy" for good. A caller's
      // own label (in props) still wins.
      accessibilityLabel={title}
      accessibilityState={{ disabled: !!inactive, busy: loading }}
      disabled={inactive}
      hitSlop={small ? 8 : undefined}
      style={(state) => [
        styles.base,
        small ? styles.small : large ? styles.large : { borderRadius: radii.md },
        variant === "primary" && { backgroundColor: state.pressed ? colors.brandFillPressed : colors.brandFill },
        variant === "inverse" && { backgroundColor: colors.foreground, opacity: state.pressed ? 0.85 : 1 },
        variant === "ink" && { backgroundColor: stage.ink, opacity: state.pressed ? 0.85 : 1 },
        variant === "secondary" && { backgroundColor: state.pressed ? colors.border : colors.muted },
        variant === "outline" && { borderWidth: 1, borderColor: colors.input, backgroundColor: state.pressed ? colors.muted : "transparent" },
        (variant === "ghost" || variant === "link") && { minHeight: 36, paddingHorizontal: 4 },
        filled && !state.pressed && !inactive && { boxShadow: shadows.button },
        inactive && { opacity: 0.6 },
        typeof style === "function" ? style(state) : style,
      ]}
      {...props}
    >
      <View style={styles.row}>
        {loading ? <ActivityIndicator color={textColor} /> : icon}
        <Text style={{ color: textColor, fontFamily: large ? fonts.sansSemibold : fonts.sansMedium, fontSize: small ? 14 : 16, lineHeight: small ? 20 : 24, textAlign: "center" }}>{title}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: { minHeight: 48, paddingHorizontal: 16, alignItems: "center", justifyContent: "center" },
  small: { minHeight: 32, paddingHorizontal: 12, borderRadius: 999 },
  large: { minHeight: 56, borderRadius: 12 },
  row: { flexDirection: "row", alignItems: "center", gap: 8 },
});
