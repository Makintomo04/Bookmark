import { Pressable, StyleSheet, View } from "react-native";
import { useTheme } from "@/lib/theme";
import { Text } from "./Text";

// One choice from a few, as a chip raised out of a track that's sunk into the page (the web's Segmented).
export function Segmented<T extends string>({ options, value, onChange, disabled, label, large }: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  disabled?: boolean;
  label?: string;
  // The size of the other rows, on a card of settings.
  large?: boolean;
}) {
  const { colors, radii, fonts, shadows } = useTheme();
  // Equal shares, unless the longest would then run to two lines on a small phone: from about 12 letters among
  // three ("Followers only"), or 9 among four.
  const uneven = options.length * Math.max(...options.map((o) => o.label.length)) > 33;
  return (
    <View style={{ gap: 8 }}>
      {label && (large ? <Text strong>{label}</Text> : <Text variant="label">{label}</Text>)}
      <View accessibilityRole="radiogroup" accessibilityLabel={label} style={[styles.track, { borderRadius: radii.pill, backgroundColor: colors.well, boxShadow: shadows.well }]}>
        {options.map((option) => {
          const selected = option.value === value;
          return (
            <Pressable
              key={option.value}
              accessibilityRole="radio"
              accessibilityState={{ checked: selected, disabled }}
              disabled={disabled}
              onPress={() => onChange(option.value)}
              style={[styles.segment, { borderRadius: radii.pill }, uneven && { flexGrow: option.label.length + 4 }, selected && { backgroundColor: colors.cardUp, boxShadow: shadows.card }]}
            >
              <Text style={{ fontFamily: fonts.sansMedium, fontSize: 14, lineHeight: 20, color: selected ? colors.foreground : colors.mutedForeground, textAlign: "center" }}>
                {option.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  track: { flexDirection: "row", padding: 4 },
  segment: { flex: 1, minHeight: 40, alignItems: "center", justifyContent: "center", paddingHorizontal: 8 },
});
