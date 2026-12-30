import { useCallback, useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import { Image } from "expo-image";
import { router, useFocusEffect } from "expo-router";
import { inviteIn } from "@bookmark/shared/appPaths";
import { WALL, holdBook } from "@bookmark/shared/heldPlace";
import { PITCH } from "@bookmark/shared/pitch";
import { Invited } from "@/components/auth/Invited";
import { ShelfRow } from "@/components/auth/ShelfRow";
import { Stage, useStageSize } from "@/components/auth/Stage";
import { Button } from "@/components/ui/Button";
import { Logo } from "@/components/ui/Logo";
import { Notice } from "@/components/ui/Notice";
import { Text } from "@/components/ui/Text";
import { useAuth } from "@/lib/auth";
import { setHeld, setInvite, useStart } from "@/lib/start";
import { useTheme } from "@/lib/theme";

// The first screen for a signed-out reader: a shelf with the ribbon hanging out of one book, the web's headline
// under it (the words live in @bookmark/shared/pitch), and the two ways in. Someone who came by an invite sees that
// instead (Invited). If the app has just signed itself out (a suspension), it says why.
const ORDER = [5, 0, 1, 2, 4, 3, 6, 9, 8, 7];
const MARKED = 1;
// Breaks before "in one app", not in the middle of it.
const HEADLINE = PITCH.headline.replace(" one app", "\u00A0one\u00A0app");
const GONE = "That invite link isn’t valid any more. Ask whoever sent it for a new one.";

export default function Welcome() {
  const invite = inviteIn(useStart((s) => s.invite));
  const [gone, setGone] = useState(false);
  // Said once: it isn't still there when they come back from the next screen.
  useFocusEffect(useCallback(() => () => setGone(false), []));
  if (invite) {
    return (
      <Invited
        key={invite.code}
        {...invite}
        onGone={() => { setInvite(null); setGone(true); }}
        onClose={() => setInvite(null)}
      />
    );
  }
  return <Shelf problem={gone ? GONE : null} />;
}

function Shelf({ problem }: { problem: string | null }) {
  const notice = useAuth((s) => s.notice) ?? problem;
  const held = useStart((s) => s.held);
  const { fonts } = useTheme();
  const { width, height, short } = useStageSize();
  // The next screen is a wall of these, so they're on their way before it opens.
  useEffect(() => { void Image.prefetch(WALL.map((b) => b.coverUrl)); }, []);
  // Their own book takes the ribbon if they've already picked one.
  const books = ORDER.map((n, i) => (i === MARKED && held ? held.book : WALL[n]));
  const pick = (index: number) => {
    if (!(held && index === MARKED)) setHeld(holdBook(WALL[ORDER[index]]));
    router.push("/place");
  };

  // Wide enough that the marked book runs off the edge, so it reads as a shelf that carries on.
  const tallest = Math.min(width * 0.8, height * (notice || held ? 0.3 : short ? 0.32 : 0.37));

  return (
    <Stage>
      {notice && <View style={{ marginBottom: 12 }}><Notice tone="error" message={notice} /></View>}
      <View style={styles.brand} accessible accessibilityRole="image" accessibilityLabel="Bookmark">
        <Logo size={22} />
        <Text maxFontSizeMultiplier={1.3} style={{ fontFamily: fonts.poster, fontSize: 21, lineHeight: 28, letterSpacing: -0.3 }}>Bookmark</Text>
      </View>
      <View style={!short && { marginTop: 12 }}>
        <ShelfRow key={held?.book.title} books={books} marked={MARKED} tallest={tallest} onPick={pick} />
      </View>
      <Text variant="poster" accessibilityRole="header" maxFontSizeMultiplier={1.25} style={[styles.headline, short && styles.headlineShort]}>{HEADLINE}</Text>
      <View style={styles.foot}>
        {held ? (
          <>
            <Button title="Save my place" size="lg" onPress={() => router.push("/save")} />
            <Button title="Pick another book" size="lg" variant="outline" onPress={() => router.push("/pick")} />
          </>
        ) : (
          <Button title="Get started" size="lg" onPress={() => router.push("/pick")} />
        )}
        <Button title="I have an account" size="lg" variant="outline" onPress={() => router.push("/sign-in")} />
      </View>
    </Stage>
  );
}

const styles = StyleSheet.create({
  brand: { flexDirection: "row", alignItems: "center", gap: 9, alignSelf: "flex-start" },
  headline: { fontSize: 38, lineHeight: 43, marginTop: 14, maxWidth: 340 },
  headlineShort: { fontSize: 30, lineHeight: 35, marginTop: 6 },
  foot: { marginTop: "auto", paddingTop: 20, gap: 10 },
});
