import { Platform, StyleSheet, Text as RNText, type TextProps } from "react-native";
import { useTheme } from "@/lib/theme";

// The type scale, after the web's: `display` is the page title (Literata, like .page-title), `hero` the
// one big moment on a screen (like .display-hero), `poster` the titles on the way in (Young Serif, the landing
// page's), and the rest Inter.
type Variant = "hero" | "poster" | "display" | "title" | "body" | "label" | "muted" | "small";

const sizes: Record<Variant, { fontSize: number; lineHeight: number }> = {
  hero: { fontSize: 40, lineHeight: 44 },
  poster: { fontSize: 32, lineHeight: 37 },
  display: { fontSize: 30, lineHeight: 36 },
  title: { fontSize: 18, lineHeight: 24 },
  body: { fontSize: 16, lineHeight: 22 },
  label: { fontSize: 14, lineHeight: 20 },
  muted: { fontSize: 14, lineHeight: 20 },
  small: { fontSize: 12, lineHeight: 16 },
};

// The serifs are taller than the lines they're set on, and Android cuts off what hangs below the last one (the tails of
// y, p and g). Room under the words, taken back by the margin, so nothing moves.
const TAILS = Platform.OS === "android" ? { paddingBottom: 8, marginBottom: -8 } : null;

export function Text({ variant = "body", style, ...props }: TextProps & { variant?: Variant }) {
  const { colors, fonts } = useTheme();
  const fontFamily =
    variant === "hero" || variant === "display" ? fonts.display
    : variant === "poster" ? fonts.poster
    : variant === "title" || variant === "label" ? fonts.sansSemibold
    : fonts.sans;
  const color = variant === "muted" || variant === "small" ? colors.mutedForeground : colors.foreground;
  const tracking = variant === "hero" ? -0.8 : variant === "poster" ? -0.6 : variant === "display" ? -0.45 : 0;
  const face = StyleSheet.flatten(style)?.fontFamily ?? fontFamily;
  const serif = face === fonts.display || face === fonts.poster;
  return <RNText {...props} style={[{ fontFamily, color, letterSpacing: tracking, ...sizes[variant] }, serif && TAILS, style]} />;
}
