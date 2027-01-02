import { Children, Fragment, type ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { useTheme } from "@/lib/theme";
import { Card } from "./Card";
import { Text } from "./Text";

// Things on a card, each a row of it with a hairline between one and the next.
export function Rows({ children }: { children: ReactNode }) {
  const { on } = useTheme();
  return Children.toArray(children).filter(Boolean).map((row, i) => (
    <Fragment key={i}>
      {i > 0 && <View style={[styles.line, { backgroundColor: on.card.border }]} />}
      <View style={styles.row}>{row}</View>
    </Fragment>
  ));
}

// A group of settings (the web's SettingsSection): what it is and a line about it, over the card that holds them. `own`
// is for a part that lays out its own rows.
export function SettingsGroup({ title, line, own, children }: { title: string; line?: string; own?: boolean; children: ReactNode }) {
  return (
    <View style={styles.group}>
      <View style={{ gap: 4 }}>
        <Text variant="lead" accessibilityRole="header">{title}</Text>
        {line ? <Text variant="muted">{line}</Text> : null}
      </View>
      <Card flush>{own ? children : <Rows>{children}</Rows>}</Card>
    </View>
  );
}

const styles = StyleSheet.create({
  // On top of the screen's own 16 between things.
  group: { gap: 16, marginTop: 24 },
  row: { paddingHorizontal: 16, paddingVertical: 16, gap: 16 },
  line: { height: StyleSheet.hairlineWidth, marginLeft: 16 },
});
