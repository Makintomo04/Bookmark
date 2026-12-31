import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { router } from "expo-router";
import { joinLabels } from "@bookmark/shared/genres";
import { MOOD_LABEL, readsLike, shownMoods, type TagAggregate } from "@bookmark/shared/workTags";
import { Chip } from "@/components/ui/Chip";
import { Text } from "@/components/ui/Text";
import { capitalise } from "@/lib/bookPageCopy";
import { useTheme } from "@/lib/theme";
import { Block } from "./Block";
import { ContentWarnings } from "./ContentWarnings";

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
  if (!tags) return null;
  const moods = shownMoods(tags.moods, tags.readers, MOODS_SHOWN).map((m) => MOOD_LABEL[m.mood]);
  const reads = readsLike(tags);
  const warnings = tags.warnings;
  if (moods.length === 0 && reads.length === 0 && warnings.length === 0) return null;
  const early = reads.length > 0 && reads.every((r) => r.early);
  return (
    <Block title={"What it’s like"}>
      {(moods.length > 0 || reads.length > 0) && (
        <View style={{ gap: 4 }}>
          {moods.length > 0 && <Text>{capitalise(joinLabels(moods))}</Text>}
          {reads.length > 0 && <Text variant="muted">{early ? "Early answers: " : ""}{reads.map((r) => r.text).join(" · ")}</Text>}
        </View>
      )}
      {warnings.length > 0 && <ContentWarnings warnings={warnings} />}
    </Block>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 4 },
});
