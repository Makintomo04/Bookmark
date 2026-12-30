import { useEffect, useRef, useState } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { Redirect, router } from "expo-router";
import { heldBookBody, keptLine, percentToSend, placeOnCopy, type HeldPlace } from "@bookmark/shared/heldPlace";
import { QuietLink } from "@/components/auth/QuietLink";
import { Board } from "@/components/auth/ShelfRow";
import { GUTTER, Stage, useStageSize } from "@/components/auth/Stage";
import { StandingBook } from "@/components/books/StandingBook";
import { Button } from "@/components/ui/Button";
import { HangingRibbon } from "@/components/ui/Ribbon";
import { Text } from "@/components/ui/Text";
import { ApiError, api } from "@/lib/api";
import { SHELF_LABELS, copyCoverLater, refreshAfterBookChange, type Book } from "@/lib/books";
import { goBack } from "@/lib/navigation";
import { setHeld, useStart } from "@/lib/start";
import { useTheme } from "@/lib/theme";

// "Page 147, kept.": the place a reader marked before they had an account goes on their shelf, and the next thing
// is offered: reading it with a friend. Opened by the app's layout on the way in, whether they've just signed up or
// turned out to have an account already, in which case the book may be on their shelf and is never moved unasked.

type State =
  | { at: "saving" }
  | { at: "kept"; bookId: string; line: string }
  | { at: "there"; copy: Book }
  | { at: "failed"; message: string };

const RIBBON = 60;

export default function Kept() {
  // Read once: it's let go of as soon as it's on the shelf, while this screen is still showing it.
  const [held] = useState(() => useStart.getState().held);
  return held ? <Keeping held={held} /> : <Redirect href="/" />;
}

function Keeping({ held }: { held: HeldPlace }) {
  const { colors, fonts } = useTheme();
  const { height, short } = useStageSize();
  const isNew = useStart((s) => s.isNew);
  const [state, setState] = useState<State>({ at: "saving" });
  const [moving, setMoving] = useState(false);
  const started = useRef(false);

  const keep = async () => {
    setState({ at: "saving" });
    try {
      setState(await putOnShelf(held));
      setHeld(null);
    } catch (e) {
      // Still on the phone, so it's tried again here or the next time the app opens.
      setState({ at: "failed", message: e instanceof ApiError ? e.message : "We couldn’t reach Bookmark. Your place is still on this phone." });
    }
  };
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    void keep();
  });

  const move = async (copy: Book) => {
    const { place, change } = placeOnCopy(held, copy);
    setMoving(true);
    try {
      await api.post("/api/book-progress", { id: copy.id, action: "progress", ...change });
      await refreshAfterBookChange();
      setState({ at: "kept", bookId: copy.id, line: keptLine(place) });
    } catch (e) {
      setState({ at: "failed", message: e instanceof ApiError ? e.message : "We couldn’t reach Bookmark. Try again from the book." });
    } finally {
      setMoving(false);
    }
  };

  const tall = height * (short ? 0.28 : 0.32);
  const kept = state.at === "kept";
  const { title, words } = wordsFor(state, held);

  return (
    <Stage>
      <Text maxFontSizeMultiplier={1.3} style={{ fontFamily: fonts.poster, fontSize: 21, lineHeight: 28, letterSpacing: -0.3 }}>Your shelf</Text>
      <View style={[styles.shelf, short && { marginTop: 12 }]}>
        <View style={styles.books}>
          <StandingBook book={held.book} height={tall} />
          {/* The space beside it is the point: this book is better with company. */}
          {(kept || state.at === "saving") && (
            <View aria-hidden style={[styles.gap, { height: tall * 0.88, width: (tall * 0.88) / 1.5, borderColor: colors.input }]}>
              <Text variant="muted" maxFontSizeMultiplier={1.2} style={{ textAlign: "center" }}>Your friend’s copy goes here</Text>
            </View>
          )}
        </View>
        <Board />
        {/* It falls when the place is really kept, not before. */}
        {kept && <HangingRibbon length={RIBBON} drop={120} style={styles.ribbon} />}
      </View>
      <View accessibilityLiveRegion="polite" style={{ gap: 8 }}>
        <Text variant="poster" accessibilityRole="header" maxFontSizeMultiplier={1.3} style={{ fontVariant: ["lining-nums"] }}>{title}</Text>
        <Text style={{ color: colors.mutedForeground, lineHeight: 23 }}>{words}</Text>
      </View>
      <View style={styles.foot}>
        {state.at === "saving" ? (
          <ActivityIndicator color={colors.mutedForeground} style={{ marginBottom: 24 }} />
        ) : state.at === "failed" ? (
          <Button title="Try again" size="lg" variant="inverse" onPress={() => void keep()} />
        ) : state.at === "there" ? (
          <>
            {state.copy.status === "STARTED" && placeOnCopy(held, state.copy).ahead && (
              <Button title={moveTitle(held, state.copy)} size="lg" variant="inverse" loading={moving} onPress={() => void move(state.copy)} />
            )}
            <Button title="Open your copy" size="lg" variant="outline" onPress={() => router.replace(`/book/${state.copy.id}` as never)} />
          </>
        ) : (
          <>
            <Button title="Invite a friend to read it" size="lg" variant="inverse" onPress={() => router.replace(`/circles/new?bookId=${state.bookId}`)} />
            {isNew && <Button title="Import from Goodreads or StoryGraph" size="lg" variant="outline" onPress={() => router.replace("/import")} />}
          </>
        )}
        {state.at !== "saving" && <QuietLink title="Go to my library" onPress={() => goBack()} />}
      </View>
    </Stage>
  );
}

async function putOnShelf(held: HeldPlace): Promise<State> {
  try {
    const saved = await api.post<{ id: string }>("/api/books", heldBookBody(held));
    const percent = percentToSend(held);
    if (percent !== null) await api.post("/api/book-progress", { id: saved.id, action: "progress", currentPercent: percent });
    void refreshAfterBookChange();
    copyCoverLater(saved.id);
    return { at: "kept", bookId: saved.id, line: keptLine(held) };
  } catch (e) {
    // It's on their shelf already. At the same page, that's this very save, whose answer never got back to us.
    const bookId = e instanceof ApiError && e.status === 409 && typeof e.body.bookId === "string" ? e.body.bookId : null;
    if (!bookId) throw e;
    const copy = await api.get<Book>(`/api/books/${encodeURIComponent(bookId)}`);
    return copy.status === "STARTED" && placeOnCopy(held, copy).same ? { at: "kept", bookId, line: keptLine(held) } : { at: "there", copy };
  }
}

const moveTitle = (held: HeldPlace, copy: Book) => {
  const { place } = placeOnCopy(held, copy);
  return place.page !== null ? `Move my place to page ${place.page}` : `Move my place to ${Math.round(place.percent)}%`;
};

function wordsFor(state: State, held: HeldPlace) {
  if (state.at === "saving") return { title: "Finding its spot…", words: `${held.book.title} is on its way to your shelf.` };
  if (state.at === "failed") return { title: "Not on your shelf yet", words: state.message };
  if (state.at === "there") return { title: "You’ve got this one", words: `${held.book.title} is already on your shelf, in ${SHELF_LABELS[state.copy.status]}.` };
  return { title: state.line, words: "Reading it with someone? Share one link. What they say about later pages stays locked until you get there." };
}

const styles = StyleSheet.create({
  shelf: { marginTop: 22, marginHorizontal: -GUTTER, marginBottom: RIBBON + 4 },
  books: { flexDirection: "row", alignItems: "flex-end", gap: 12, paddingHorizontal: GUTTER },
  // Its foot tucks under the board: Android only dashes a border that goes all the way round.
  gap: { marginBottom: -2, borderWidth: 1.5, borderStyle: "dashed", borderTopLeftRadius: 4, borderTopRightRadius: 6, alignItems: "center", justifyContent: "center", padding: 10 },
  ribbon: { position: "absolute", bottom: 10 - RIBBON, left: GUTTER + 40 },
  foot: { marginTop: "auto", paddingTop: 20, gap: 10 },
});
