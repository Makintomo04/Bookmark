import { Platform, StyleSheet, Text as RNText, type TextProps } from "react-native";
import { typeScale, type TypeStep } from "@bookmark/shared/tokens";
import { useTheme } from "@/lib/theme";

// The seven type steps the website uses too (typeScale in packages/shared/src/tokens.ts). `display` is the page title,
// and `poster` is the same step in Young Serif, the landing page's face, for the titles on the way in. `section` heads
// a part of a screen and `lead` names a card. `title` is the old section heading, between two steps: use `section`.
type Variant = "hero" | "poster" | "display" | "section" | "lead" | "title" | "body" | "label" | "muted" | "small";

const step = ({ size, line, tracking = 0 }: TypeStep) => ({ fontSize: size, lineHeight: line, letterSpacing: size * tracking });

const sizes: Record<Variant, { fontSize: number; lineHeight: number; letterSpacing: number }> = {
  hero: step(typeScale.hero),
  poster: step(typeScale.title),
  display: step(typeScale.title),
  section: step(typeScale.section),
  lead: step(typeScale.lead),
  title: { fontSize: 18, lineHeight: 24, letterSpacing: 0 },
  body: step(typeScale.body),
  label: step(typeScale.ui),
  muted: step(typeScale.ui),
  small: step(typeScale.caption),
};

const LITERATA: Variant[] = ["hero", "display", "section", "lead"];

// The serifs are taller than the lines they're set on, and Android cuts off what hangs below the last one (the tails of
// y, p and g). Room under the words, taken back by the margin, so nothing moves.
const TAILS = Platform.OS === "android" ? { paddingBottom: 8, marginBottom: -8 } : null;

export function Text({ variant = "body", style, ...props }: TextProps & { variant?: Variant }) {
  const { colors, fonts } = useTheme();
  const fontFamily =
    LITERATA.includes(variant) ? fonts.display
    : variant === "poster" ? fonts.poster
    : variant === "title" || variant === "label" ? fonts.sansSemibold
    : fonts.sans;
  const color = variant === "muted" || variant === "small" ? colors.mutedForeground : colors.foreground;
  const face = StyleSheet.flatten(style)?.fontFamily ?? fontFamily;
  const serif = face === fonts.display || face === fonts.poster;
  return <RNText {...props} style={[{ fontFamily, color, ...sizes[variant] }, serif && TAILS, style]} />;
}
