import { useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, TextInput, View } from "react-native";
import { router } from "expo-router";
import { Search } from "lucide-react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";
import { WALL, holdBook } from "@bookmark/shared/heldPlace";
import { QuietLink } from "@/components/auth/QuietLink";
import { BackButton, GUTTER, useStageSize } from "@/components/auth/Stage";
import { BookCover } from "@/components/books/BookCover";
import { StandingBook } from "@/components/books/StandingBook";
import { Button } from "@/components/ui/Button";
import { Notice } from "@/components/ui/Notice";
import { Text } from "@/components/ui/Text";
import { setHeld } from "@/lib/start";
import { useTheme } from "@/lib/theme";
import { useBookSearch, type FoundBook } from "@/lib/useBookSearch";

const COLUMNS = 3;
const GAP = 16;
// The foot of the wall, where the covers fade out behind the way past them.
const FADE = 100;

// "What are you reading?", before any account: a wall of books to tap, and search for everything else (it works
// signed out). Between books is an answer too.
export default function Pick() {
  const { colors, fonts, radii } = useTheme();
  const insets = useSafeAreaInsets();
  const { width, short } = useStageSize();
  const [query, setQuery] = useState("");
  const [focused, setFocused] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const { results, isSearching, failed } = useBookSearch(query, { attempt });
  const searching = query.trim().length > 0;
  const cover = Math.floor((width - GUTTER * 2 - GAP * (COLUMNS - 1)) / COLUMNS);

  const choose = (book: FoundBook) => {
    setHeld(holdBook(book));
    router.push("/place");
  };
  const between = () => {
    setHeld(null);
    router.push("/save");
  };

  return (
    <View style={[styles.fill, { backgroundColor: colors.background }]}>
      <View style={[styles.column, styles.head, { paddingTop: insets.top + 8 }]}>
        <BackButton onPress={() => (router.canGoBack() ? router.back() : router.replace("/"))} />
        <Text variant="poster" accessibilityRole="header" maxFontSizeMultiplier={1.3} style={[styles.title, short && styles.titleShort]}>What are you reading?</Text>
        <View style={[styles.search, { borderRadius: 12, borderColor: focused ? colors.ring : colors.input }]}>
          <Search size={19} color={colors.mutedForeground} />
          <TextInput
            accessibilityLabel="Search by title or author"
            placeholder="Search by title or author"
            placeholderTextColor={colors.mutedForeground}
            value={query}
            onChangeText={setQuery}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            autoCorrect={false}
            returnKeyType="search"
            clearButtonMode="while-editing"
            style={[styles.input, { color: colors.foreground, fontFamily: fonts.sans }]}
          />
        </View>
      </View>
      {searching ? (
        <ScrollView style={styles.fill} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" contentContainerStyle={[styles.column, styles.results, { paddingBottom: insets.bottom + 24 }]}>
          {isSearching && <ActivityIndicator color={colors.mutedForeground} style={{ marginVertical: 12 }} />}
          {failed && (
            <View style={{ gap: 8 }}>
              <Notice tone="error" message="Search isn’t answering right now." />
              <Button title="Try again" variant="outline" onPress={() => setAttempt((n) => n + 1)} />
            </View>
          )}
          {results.map((book, i) => (
            <Pressable
              key={`${book.workKey ?? book.title}-${i}`}
              accessibilityRole="button"
              accessibilityLabel={`${book.title} by ${book.author}`}
              onPress={() => choose(book)}
              style={({ pressed }) => [styles.result, { borderRadius: radii.md, backgroundColor: pressed ? colors.muted : "transparent" }]}
            >
              <BookCover lift book={{ title: book.title, author: book.author, coverImage: book.coverUrl }} width={48} />
              <View style={{ flex: 1, gap: 4 }}>
                <Text numberOfLines={2} style={{ fontFamily: fonts.sansMedium }}>{book.title}</Text>
                <Text variant="muted" numberOfLines={1}>{book.author}</Text>
              </View>
            </Pressable>
          ))}
          {!isSearching && !failed && query.trim().length >= 3 && (
            <View style={styles.none}>
              <Text variant="muted">{results.length ? "Not the one? You can add any book by hand once you’re in." : "No matches. Check the spelling, or add it by hand once you’re in."}</Text>
              <Button title="Carry on without a book" variant="outline" onPress={between} />
            </View>
          )}
        </ScrollView>
      ) : (
        <View style={styles.fill}>
          <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={[styles.column, styles.wall, { paddingBottom: insets.bottom + FADE + 4 }]}>
            {WALL.map((book) => (
              <Pressable key={book.workKey} accessibilityRole="button" accessibilityLabel={`${book.title} by ${book.author}`} onPress={() => choose(book)} style={({ pressed }) => pressed && { transform: [{ scale: 0.96 }] }}>
                <StandingBook book={book} height={cover * 1.5} />
              </Pressable>
            ))}
          </ScrollView>
          <View style={[styles.under, { height: FADE + insets.bottom, paddingBottom: insets.bottom + 14 }]}>
            {/* A height in points: Android can’t take a share of a box that sizes itself. */}
            <Svg style={styles.fade} width="100%" height={FADE + insets.bottom}>
              <Defs>
                <LinearGradient id="wall-fade" x1="0" y1="0" x2="0" y2="1">
                  <Stop offset="0" stopColor={colors.background} stopOpacity={0} />
                  <Stop offset="0.45" stopColor={colors.background} stopOpacity={1} />
                </LinearGradient>
              </Defs>
              <Rect width="100%" height="100%" fill="url(#wall-fade)" />
            </Svg>
            <QuietLink title="I’m between books" onPress={between} />
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  column: { width: "100%", maxWidth: 560, alignSelf: "center", paddingHorizontal: GUTTER },
  head: { paddingBottom: 4 },
  title: { marginTop: 4, maxWidth: 280 },
  titleShort: { fontSize: 28, lineHeight: 36, marginTop: 0, maxWidth: undefined },
  search: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 50, borderWidth: 1, paddingHorizontal: 16, marginTop: 16 },
  // The border is the focus edge, as in TextField.
  input: { flex: 1, alignSelf: "stretch", fontSize: 16, minHeight: 48, outlineWidth: 0, outlineStyle: "solid" },
  wall: { flexDirection: "row", flexWrap: "wrap", gap: GAP, paddingTop: 16 },
  results: { gap: 4, paddingTop: 12 },
  result: { flexDirection: "row", alignItems: "center", gap: 16, padding: 8, marginHorizontal: -8 },
  none: { gap: 12, paddingTop: 12 },
  under: { position: "absolute", left: 0, right: 0, bottom: 0, justifyContent: "flex-end", pointerEvents: "box-none" },
  fade: { position: "absolute", left: 0, top: 0, pointerEvents: "none" },
});
