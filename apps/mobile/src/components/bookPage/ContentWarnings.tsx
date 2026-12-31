import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { ChevronDown, ChevronUp, ShieldAlert } from "lucide-react-native";
import { WARNING_LEVEL_LABEL, type WarningLevel } from "@bookmark/shared/workTags";
import { Text } from "@/components/ui/Text";
import { capitalise } from "@/lib/bookPageCopy";
import { useTheme } from "@/lib/theme";

// How many content warnings readers have flagged, opening to what they are and how strong.
export function ContentWarnings({ warnings }: { warnings: { topic: string; level: WarningLevel }[] }) {
  const { colors, radii, fonts } = useTheme();
  const [open, setOpen] = useState(false);
  const count = `${warnings.length} content ${warnings.length === 1 ? "warning" : "warnings"}`;
  const Chevron = open ? ChevronUp : ChevronDown;
  return (
    <View style={[styles.box, { borderColor: colors.input, borderRadius: radii.md }]}>
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }} accessibilityLabel={count} accessibilityHint={open ? "Hides them" : "Shows them"} onPress={() => setOpen(!open)} style={styles.head}>
        <ShieldAlert size={18} color={colors.mutedForeground} />
        <Text style={{ flex: 1, fontFamily: fonts.sansMedium, fontSize: 15 }}>{count}</Text>
        <Chevron size={18} color={colors.mutedForeground} />
      </Pressable>
      {open && (
        <View style={styles.list}>
          {warnings.map((w) => (
            <View key={w.topic} style={styles.warning}>
              <Text style={{ flex: 1, fontSize: 15 }}>{w.topic}</Text>
              <Text variant="muted">{capitalise(WARNING_LEVEL_LABEL[w.level])}</Text>
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { borderWidth: 1 },
  head: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: 48, paddingHorizontal: 14 },
  list: { paddingHorizontal: 14, paddingBottom: 12, gap: 8 },
  warning: { flexDirection: "row", alignItems: "baseline", gap: 12 },
});
