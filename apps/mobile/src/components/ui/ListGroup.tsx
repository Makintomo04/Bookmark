import { Children, Fragment, isValidElement, type ComponentType, type ReactNode } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { ChevronRight } from "lucide-react-native";
import { useTheme } from "@/lib/theme";
import { Card } from "./Card";
import { Text } from "./Text";

// A titled group of rows on one card, divided by hairlines: the settings-style list the More tab is made of,
// in place of a stack of full-width buttons. `flat` puts the rows straight on the page, in line with the rest of it.
export function ListGroup({ label, flat, children }: { label?: string; flat?: boolean; children: ReactNode }) {
  const { on, colors } = useTheme();
  const rows = Children.toArray(children).filter(Boolean);
  // The hairline starts under the words: past the icon, where there is one.
  const inset = (row: ReactNode) => (isValidElement<{ icon?: unknown }>(row) && row.props.icon === undefined && row.type === ListRow ? 16 : 52);
  if (flat) {
    return (
      <View style={styles.flat}>
        {rows.map((row, i) => (
          <Fragment key={i}>
            <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: colors.border, marginHorizontal: 16 }} />
            {row}
          </Fragment>
        ))}
      </View>
    );
  }
  return (
    <View style={{ gap: 8 }}>
      {label && <Text variant="muted" accessibilityRole="header" style={{ paddingHorizontal: 16 }}>{label}</Text>}
      <Card flush>
        {rows.map((row, i) => (
          <Fragment key={i}>
            {i > 0 && <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: on.card.border, marginLeft: inset(row) }} />}
            {row}
          </Fragment>
        ))}
      </Card>
    </View>
  );
}

// One row: a muted line icon, the label, an optional value or badge on the right, and a chevron when it
// goes somewhere. `danger` is for Sign out.
export function ListRow({ icon: Icon, label, value, badge, onPress, tone, chevron = true, accessibilityHint }: {
  icon?: ComponentType<{ size?: number; color?: string; strokeWidth?: number }>;
  label: string;
  value?: string;
  badge?: ReactNode;
  onPress: () => void;
  tone?: "danger";
  chevron?: boolean;
  accessibilityHint?: string;
}) {
  const { colors } = useTheme();
  const ink = tone === "danger" ? colors.danger : colors.foreground;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={value ? `${label}, ${value}` : label}
      accessibilityHint={accessibilityHint}
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.muted }]}
    >
      {Icon && <Icon size={20} strokeWidth={1.75} color={tone === "danger" ? colors.danger : colors.mutedForeground} />}
      <Text style={{ flex: 1, color: ink, paddingVertical: 12 }} numberOfLines={2}>{label}</Text>
      {badge}
      {value !== undefined && <Text variant="muted">{value}</Text>}
      {chevron && <ChevronRight size={16} color={colors.mutedForeground} />}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  // Out to the screen's edges, so a row lights up the whole way across under a finger.
  flat: { marginHorizontal: -16 },
  row: { flexDirection: "row", alignItems: "center", gap: 16, minHeight: 56, paddingHorizontal: 16 },
});
