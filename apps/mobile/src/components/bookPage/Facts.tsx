import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import Svg, { Path } from "react-native-svg";
import { brand } from "@bookmark/shared/tokens";
import { PACE_LABEL, SPICE_LABEL, SPICE_MAX, type TagAggregate } from "@bookmark/shared/workTags";
import { SpiceFlames } from "@/components/books/Spice";
import { Card } from "@/components/ui/Card";
import { Text } from "@/components/ui/Text";
import type { RatingSummary } from "@/lib/bookPage";
import { capitalise, ratingsText } from "@/lib/bookPageCopy";
import { useTheme } from "@/lib/theme";

// The book at a glance: its rating, how spicy and how fast, each only once readers have said. An answer from a
// few readers so far is marked early, as everywhere else.
export function Facts({ rating, tags }: { rating: RatingSummary | null; tags: TagAggregate | undefined }) {
  const { on } = useTheme();
  const spice = tags?.spiceApplies ? tags.spice.level ?? tags.spice.early : null;
  const pace = tags?.pace ? tags.pace.value ?? tags.pace.early : null;
  const early = (settled: unknown) => (settled == null ? " · early" : "");
  const facts: { key: string; top: ReactNode; under: string; label: string }[] = [];
  if (rating) {
    facts.push({
      key: "rating",
      top: <><Svg width={16} height={16} viewBox="0 0 24 24"><Path d={STAR} fill={brand.DEFAULT} /></Svg><Text strong>{rating.average.toFixed(1)}</Text></>,
      under: ratingsText(rating.count),
      label: `Rated ${rating.average} out of 5, ${ratingsText(rating.count)}`,
    });
  }
  if (spice != null) {
    facts.push({ key: "spice", top: <SpiceFlames level={spice} size={16} />, under: `${spice === 0 ? "No spice" : capitalise(SPICE_LABEL[spice])}${early(tags?.spice.level)}`, label: `Spice ${spice} of ${SPICE_MAX}, ${SPICE_LABEL[spice]}${tags?.spice.level == null ? ", from a few readers so far" : ""}` });
  }
  if (pace) {
    facts.push({ key: "pace", top: <Text strong>{capitalise(PACE_LABEL[pace])}</Text>, under: `Pace${early(tags?.pace.value)}`, label: `${capitalise(PACE_LABEL[pace])} pace${tags?.pace.value == null ? ", from a few readers so far" : ""}` });
  }
  if (facts.length === 0) return null;
  // One alone is a line of its own: a card would be mostly empty.
  if (facts.length === 1) {
    const [{ top, under, label }] = facts;
    return <View accessible accessibilityLabel={label} style={styles.alone}>{top}<Text variant="muted">{under}</Text></View>;
  }
  return (
    <Card style={styles.row}>
      {facts.map((fact, i) => (
        <View key={fact.key} accessible accessibilityLabel={fact.label} style={[styles.fact, i > 0 && { borderLeftWidth: 1, borderLeftColor: on.card.border }]}>
          <View style={styles.top}>{fact.top}</View>
          <Text variant="small">{fact.under}</Text>
        </View>
      ))}
    </Card>
  );
}

const STAR = "M12 2l2.9 6.6 7.1.6-5.4 4.7 1.6 7.1L12 17.3 5.8 21l1.6-7.1L2 9.2l7.1-.6z";

const styles = StyleSheet.create({
  row: { flexDirection: "row" },
  alone: { flexDirection: "row", alignItems: "center", gap: 8 },
  fact: { flex: 1, alignItems: "center", gap: 4 },
  top: { height: 24, flexDirection: "row", alignItems: "center", gap: 4 },
});
