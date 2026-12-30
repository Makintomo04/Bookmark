import { Pressable, StyleSheet } from "react-native";
import { Text } from "@/components/ui/Text";
import { useTheme } from "@/lib/theme";

// The way past, under the buttons: there for whoever's looking for it.
export function QuietLink({ title, onPress }: { title: string; onPress: () => void }) {
  const { colors, fonts } = useTheme();
  return (
    <Pressable accessibilityRole="button" onPress={onPress} hitSlop={4} style={({ pressed }) => [styles.target, pressed && { opacity: 0.6 }]}>
      <Text style={{ color: colors.mutedForeground, fontFamily: fonts.sansMedium, textDecorationLine: "underline" }}>{title}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  target: { minHeight: 44, alignSelf: "center", justifyContent: "center", paddingHorizontal: 12 },
});
