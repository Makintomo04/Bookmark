import { Pressable, StyleSheet, View } from "react-native";
import { SwitchTrack } from "./Switch";
import { Text } from "./Text";

// A setting that's on or off, with what it does underneath. Settings and the reminders sheet. The whole row turns it.
export function Toggle({ label, hint, value, onChange, disabled }: { label: string; hint: string; value: boolean; onChange: (v: boolean) => void; disabled?: boolean }) {
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityState={{ checked: value, disabled: !!disabled }}
      accessibilityLabel={label}
      accessibilityHint={hint}
      disabled={disabled}
      onPress={() => onChange(!value)}
      style={[styles.toggle, disabled && { opacity: 0.6 }]}
    >
      <View style={{ flex: 1, gap: 4 }}>
        <Text variant="label">{label}</Text>
        <Text variant="muted">{hint}</Text>
      </View>
      <SwitchTrack on={value} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  toggle: { flexDirection: "row", alignItems: "center", gap: 16 },
});
