import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Redirect, router } from "expo-router";
import { Pencil } from "lucide-react-native";
import { placeAtPercent, placeLine, placeQuip } from "@bookmark/shared/heldPlace";
import { RIBBON_REACH, RibbonPlace } from "@/components/auth/RibbonPlace";
import { BackButton, GUTTER, Stage, useStageSize } from "@/components/auth/Stage";
import { TypePlaceSheet } from "@/components/auth/TypePlaceSheet";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { setHeld, useStart } from "@/lib/start";
import { stage, useTheme } from "@/lib/theme";

// "Where are you up to?": pull the ribbon to your page. It's kept on the phone as it moves.
export default function Place() {
  const held = useStart((s) => s.held);
  const { fonts } = useTheme();
  const { width, height, short } = useStageSize();
  const [typing, setTyping] = useState(false);
  if (!held) return <Redirect href="/pick" />;
  const page = held.pages ? `Page ${held.page} of ${held.pages}` : null;
  // As tall as leaves room for the words, and never so wide that the ribbon runs off the screen.
  const tall = Math.min(height * (short ? 0.38 : 0.42), (width - GUTTER - RIBBON_REACH - 4) * 1.5);

  return (
    <Stage rose>
      <BackButton colour={stage.ink} onPress={() => (router.canGoBack() ? router.back() : router.replace("/pick"))} />
      <Text variant="poster" accessibilityRole="header" maxFontSizeMultiplier={1.3} style={[styles.title, short && styles.titleShort]}>Where are you up to?</Text>
      <View style={[styles.book, short && { marginTop: 16 }]}>
        <RibbonPlace book={held.book} height={tall} percent={Math.round(held.percent)} spoken={placeLine(held)} onChange={(percent) => setHeld(placeAtPercent(held, percent))} />
      </View>
      <View style={styles.at}>
        <Text
          aria-hidden
          maxFontSizeMultiplier={1.1}
          style={[styles.percent, { fontFamily: fonts.poster }, short && styles.percentShort]}
        >
          {Math.round(held.percent)}%
        </Text>
        <Pressable accessibilityRole="button" accessibilityLabel={page ? `${page}. Type it instead` : "Type your page"} hitSlop={12} onPress={() => setTyping(true)} style={({ pressed }) => [styles.type, pressed && { opacity: 0.6 }]}>
          <Text style={[styles.line, { fontFamily: fonts.sansSemibold }]}>{page ?? "Type your page"}</Text>
          <Pencil size={15} color={stage.roseMuted} />
        </Pressable>
      </View>
      <Text style={styles.quip}>{held.percent === 0 ? "Pull the ribbon down to your page." : placeQuip(held.percent)}</Text>
      <View style={styles.foot}>
        <Button title="Keep my place" variant="ink" size="lg" onPress={() => router.push("/save")} />
      </View>
      {typing && <TypePlaceSheet held={held} onClose={() => setTyping(false)} onDone={(next) => { setHeld(next); setTyping(false); }} />}
    </Stage>
  );
}

const styles = StyleSheet.create({
  title: { color: stage.ink, marginTop: 4 },
  titleShort: { fontSize: 27, lineHeight: 32, marginTop: 0 },
  book: { marginTop: 24 },
  at: { flexDirection: "row", flexWrap: "wrap", alignItems: "baseline", columnGap: 16, marginTop: 16 },
  percent: { color: stage.ink, fontSize: 78, lineHeight: 92, letterSpacing: -3.4, marginLeft: -3, fontVariant: ["lining-nums"] },
  percentShort: { fontSize: 56, lineHeight: 66, letterSpacing: -2.4 },
  type: { flexDirection: "row", alignItems: "center", gap: 8 },
  line: { color: stage.ink, fontSize: 16, lineHeight: 24, fontVariant: ["tabular-nums"] },
  quip: { color: stage.roseMuted, lineHeight: 24 },
  foot: { marginTop: "auto", paddingTop: 16 },
});
