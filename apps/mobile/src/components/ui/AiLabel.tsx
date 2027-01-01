import { StyleSheet, View } from "react-native";
import { Feather } from "lucide-react-native";
import { useTheme } from "@/lib/theme";
import { Text } from "./Text";

// Marks every piece of text the model wrote. The rule from the strategy: AI is always labelled.
export function AiLabel() {
  const { colors } = useTheme();
  return (
    <View style={[styles.label, { backgroundColor: colors.muted }]} accessibilityLabel="Written by AI">
      <Feather size={12} color={colors.brand} />
      <Text variant="small" style={{ color: colors.brandText }}>AI</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  label: { flexDirection: "row", alignItems: "center", gap: 4, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 4, alignSelf: "flex-start" },
});
