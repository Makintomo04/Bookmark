import type { ReactNode } from "react";
import { Pressable, StyleSheet, View, type PressableProps, type StyleProp, type ViewStyle } from "react-native";
import { OnLayer, useTheme } from "@/lib/theme";

type CardProps = Omit<PressableProps, "children" | "style"> & {
  children: ReactNode;
  // Rows that reach the card's edges (a list) take `flush`, which also keeps them inside its corners.
  flush?: boolean;
  // A plain panel, with no shadow: for a group that needs holding together on a page whose depth is its books.
  flat?: boolean;
  style?: StyleProp<ViewStyle>;
};

// A card, sitting on the page: the web's .raised. Its fill and its shadow say it's a card, so it has no outline.
// With `onPress` the whole of it is one button, which sinks a little under a finger.
export function Card({ children, flush, flat, style, onPress, ...props }: CardProps) {
  const { colors, on, layer, radii, shadows } = useTheme();
  // On a sheet it keeps the sheet's greys, which are already a step lighter.
  const inside = layer === "float" ? "float" : "card";
  const base = [{ backgroundColor: colors.card, borderRadius: radii.card, boxShadow: flat ? undefined : shadows.card }, flush ? styles.flush : styles.card];
  const body = <OnLayer value={inside}>{children}</OnLayer>;
  if (!onPress) return <View {...props} style={[base, style]}>{body}</View>;
  return (
    <Pressable
      accessibilityRole="button"
      {...props}
      onPress={onPress}
      style={({ pressed }) => [base, style, pressed && { backgroundColor: on[inside].muted, transform: [{ scale: 0.99 }] }]}
    >
      {body}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { padding: 16 },
  flush: { overflow: "hidden" },
});
