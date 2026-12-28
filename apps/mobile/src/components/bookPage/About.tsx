import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { router } from "expo-router";
import { ChevronDown, ChevronUp, ShieldAlert } from "lucide-react-native";
import { joinLabels } from "@bookmark/shared/genres";
import { MOOD_LABEL, WARNING_LEVEL_LABEL, readsLike, shownMoods, type TagAggregate } from "@bookmark/shared/workTags";
import { Chip } from "@/components/ui/Chip";
import { Text } from "@/components/ui/Text";
import { capitalise } from "@/lib/bookPageCopy";
import { useTheme } from "@/lib/theme";
import { Block } from "./Block";

// About five lines on a phone; anything shorter shows whole.
const CLAMP_CHARS = 230;
const CLAMP_LINES = 5;
const MOODS_SHOWN = 4;

export function AboutBook({ description, genres }: { description: string | null; genres: { slug: string; label: string }[] }) {
  const { fonts } = useTheme();
  const [open, setOpen] = useState(false);
  if (!description && genres.length === 0) return null;
  // Clamped, it runs on as one paragraph: a blank line would use up the space and leave the "…" on its own.
  const shown = open ? description : description?.replace(/\s*\n\s*/g, " ");
  const long = !!description && description.length > CLAMP_CHARS;
  return (
    <Block title="About this book">
      {description
        ? <Text style={{ lineHeight: 25 }} numberOfLines={long && !open ? CLAMP_LINES : undefined}>{long ? shown : description}</Text>
        : <Text variant="muted">We don{"’"}t have a description for this book yet.</Text>}
      {long && (
        <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }} onPress={() => setOpen(!open)} hitSlop={12} style={{ alignSelf: "flex-start" }}>
          <Text style={{ fontFamily: fonts.sansMedium, fontSize: 15, textDecorationLine: "underline" }}>{open ? "Show less" : "Read more"}</Text>
        </Pressable>
      )}
      {genres.length > 0 && (
        <View style={styles.chips}>
          {genres.map((g) => <Chip key={g.slug} label={g.label} selected={false} accessibilityRole="link" onPress={() => router.push(`/discover/genre/${g.slug}`)} />)}
        </View>
      )}
    </Block>
  );
}

// What readers say it's like to read: moods, pace and ending, and what to be warned about.
export function WhatItsLike({ tags }: { tags: TagAggregate | undefined }) {
  const { colors, radii, fonts } = useTheme();
  const [open, setOpen] = useState(false);
  if (!tags) return null;
  const moods = shownMoods(tags.moods, tags.readers, MOODS_SHOWN).map((m) => MOOD_LABEL[m.mood]);
  const reads = readsLike(tags);
  const warnings = tags.warnings;
  if (moods.length === 0 && reads.length === 0 && warnings.length === 0) return null;
  const early = reads.length > 0 && reads.every((r) => r.early);
  const count = `${warnings.length} content ${warnings.length === 1 ? "warning" : "warnings"}`;
  const Chevron = open ? ChevronUp : ChevronDown;
  return (
    <Block title={"What it’s like"}>
      {(moods.length > 0 || reads.length > 0) && (
        <View style={{ gap: 4 }}>
          {moods.length > 0 && <Text>{capitalise(joinLabels(moods))}</Text>}
          {reads.length > 0 && <Text variant="muted">{early ? "Early answers: " : ""}{reads.map((r) => r.text).join(" · ")}</Text>}
        </View>
      )}
      {warnings.length > 0 && (
        <View style={[styles.warnings, { borderColor: colors.input, borderRadius: radii.md }]}>
          <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }} accessibilityLabel={count} accessibilityHint={open ? "Hides them" : "Shows them"} onPress={() => setOpen(!open)} style={styles.warningsHead}>
            <ShieldAlert size={18} color={colors.mutedForeground} />
            <Text style={{ flex: 1, fontFamily: fonts.sansMedium, fontSize: 15 }}>{count}</Text>
            <Chevron size={18} color={colors.mutedForeground} />
          </Pressable>
          {open && (
            <View style={styles.warningsList}>
              {warnings.map((w) => (
                <View key={w.topic} style={styles.warning}>
                  <Text style={{ flex: 1, fontSize: 15 }}>{w.topic}</Text>
                  <Text variant="muted">{capitalise(WARNING_LEVEL_LABEL[w.level])}</Text>
                </View>
              ))}
            </View>
          )}
        </View>
      )}
    </Block>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 4 },
  warnings: { borderWidth: 1 },
  warningsHead: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: 48, paddingHorizontal: 14 },
  warningsList: { paddingHorizontal: 14, paddingBottom: 12, gap: 8 },
  warning: { flexDirection: "row", alignItems: "baseline", gap: 12 },
});
