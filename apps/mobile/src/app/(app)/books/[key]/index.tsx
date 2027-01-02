import { useCallback, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, View } from "react-native";
import { Stack, router, useFocusEffect, useLocalSearchParams } from "expo-router";
import useSWR from "swr";
import { Ellipsis } from "lucide-react-native";
import { authorNames, isLinkableAuthor } from "@bookmark/shared/authors";
import type { EarnMoment } from "@bookmark/shared/earnMoment";
import { seriesPlaceLabel } from "@bookmark/shared/series";
import type { TagAggregate } from "@bookmark/shared/workTags";
import { AuthorNames } from "@/components/authors/AuthorNames";
import { BookCover } from "@/components/books/BookCover";
import { AboutBook, WhatItsLike } from "@/components/bookPage/About";
import { Block, CoverShelf } from "@/components/bookPage/Block";
import { BookGlow } from "@/components/bookPage/BookGlow";
import { BookSheet, type SheetKind } from "@/components/bookPage/BookSheet";
import { Facts } from "@/components/bookPage/Facts";
import { Circles, Friends } from "@/components/bookPage/People";
import { Reviews } from "@/components/bookPage/Reviews";
import { ShelfAction } from "@/components/bookPage/ShelfAction";
import { SeriesSection } from "@/components/series/SeriesSection";
import { Button } from "@/components/ui/Button";
import { ListGroup, ListRow } from "@/components/ui/ListGroup";
import { Notice } from "@/components/ui/Notice";
import { Screen } from "@/components/ui/Screen";
import { Text } from "@/components/ui/Text";
import { ApiError, api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { authorPath } from "@/lib/authors";
import { bookCirclesKey, bookPageKey, bookReviewsKey, bookSimilarKey, bookTagsKey, openBookPage, type BookCircle, type BookPage, type BookReviews } from "@/lib/bookPage";
import { copyCoverLater, refreshAfterBookChange, saveBook } from "@/lib/books";
import { addBook } from "@/lib/discover";
import { celebrate } from "@/lib/earnMoment";
import { goBack } from "@/lib/navigation";
import type { FoundBook } from "@/lib/useBookSearch";
import { useTheme } from "@/lib/theme";

// Beside a 128px cover there's room for about ten letters a line at the full size.
const longTitle = (title: string) => title.length > 34 || title.split(/\s+/).some((word) => word.length > 10);

// A book's page (the web's /books/<key>), wherever it's opened from: a friend's post or profile, Discover, a list, a
// series. What it is, where the reader's friends have got to with it, what readers say it's like, and one thing to
// do. The reader's own copy (progress, review, reads) is its own screen, /book/<copy id>, which Update opens.
export default function BookPageScreen() {
  // Whatever opened it passes on the title, author and cover, so they're here while the rest loads.
  const { key = "", title, author, cover } = useLocalSearchParams<{ key: string; title?: string; author?: string; cover?: string }>();
  const { colors, shadows } = useTheme();
  const me = useAuth((s) => s.user?.id);
  const { data: page, error, mutate } = useSWR<BookPage>(bookPageKey(key));
  const { data: tags } = useSWR<TagAggregate>(bookTagsKey(key));
  const { data: reviews } = useSWR<BookReviews>(bookReviewsKey(key));
  const { data: similar } = useSWR<{ books: FoundBook[] }>(bookSimilarKey(key));
  const copy = page?.copy ?? null;
  const { data: circleList, mutate: refreshCircles } = useSWR<{ buddyReads: BookCircle[] }>(copy ? bookCirclesKey(copy.bookId) : null);
  // Back from Update or the circle: where everyone is may have moved on.
  useFocusEffect(useCallback(() => { void refreshCircles(); }, [refreshCircles]));
  const [sheet, setSheet] = useState<SheetKind | null>(null);
  const [busy, setBusy] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  if (error && !page) {
    const missing = error instanceof ApiError && error.status === 404;
    return (
      <Screen>
        <Text variant="display">{missing ? "We can't find this book" : "Couldn't load this book"}</Text>
        <Text variant="muted">{missing ? "It may have moved in the catalogue we look books up in, or that catalogue isn't answering. Try again in a minute." : "Check your connection and try again."}</Text>
        <Button title="Try again" variant="outline" onPress={() => mutate()} />
        {missing && <Button title="Go back" variant="secondary" onPress={() => goBack()} />}
      </Screen>
    );
  }

  const book = page?.book ?? { title: title ?? "", author: author ?? "", coverUrl: cover ?? null, pages: null, year: null };
  const circles = circleList?.buddyReads.filter((c) => c.status === "ACTIVE") ?? [];
  const inCircle = new Set(circles.flatMap((c) => c.members.flatMap((m) => (m.userId !== me && m.username ? [m.username] : []))));
  // A circle is for a book being read or about to be.
  const canStartCircle = circles.length === 0 && (!copy || ["NOT_STARTED", "STARTED", "PAUSED"].includes(copy.status));
  const facts = [book.pages ? `${book.pages.toLocaleString("en-GB")} pages` : null, book.year ? String(book.year) : null].filter(Boolean).join(" · ");
  const lead = authorNames(book.author).find(isLinkableAuthor);

  const startCircle = () => {
    if (copy) router.push(`/circles/new?bookId=${copy.bookId}`);
    else if (page) addBook(page.book, "NOT_STARTED", true);
  };

  const toShelf = async (shelf: "STARTED" | "NOT_STARTED" | "NOT_INTERESTED") => {
    if (!page || busy) return;
    setBusy(true);
    setSaveError(null);
    try {
      if (copy) {
        await saveBook({ id: copy.bookId, action: shelf === "NOT_INTERESTED" ? "notInterested" : "start" });
      } else {
        const saved = await api.post<{ id: string; earnMoment?: EarnMoment | null }>("/api/books", {
          title: page.book.title, author: page.book.author, pages: page.book.pages ?? undefined, coverImgSrc: page.book.coverUrl ?? "", workKey: page.book.workKey ?? undefined, status: shelf,
        });
        await refreshAfterBookChange();
        celebrate(saved.earnMoment);
        copyCoverLater(saved.id);
      }
    } catch (e) {
      setSaveError(e instanceof ApiError ? e.message : "Couldn't save that. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen edges={["left", "right"]}>
      <Stack.Screen
        options={{
          title: "",
          headerRight: () => page ? (
            <Pressable accessibilityRole="button" accessibilityLabel="More for this book" onPress={() => setSheet("menu")} hitSlop={8} style={styles.more}>
              <Ellipsis size={24} color={colors.foreground} />
            </Pressable>
          ) : null,
        }}
      />
      <View style={styles.page}>
        {/* Opened from a link outside the app, it isn't known yet which book this is. */}
        {book.title ? <BookGlow book={book} /> : null}
        <View style={styles.hero}>
          {book.title
            ? <View style={{ boxShadow: shadows["book-lg"] }}><BookCover book={{ title: book.title, author: book.author, coverImage: book.coverUrl }} width={128} /></View>
            : <View style={[styles.noCover, { backgroundColor: colors.muted }]} />}
          <View style={styles.heroText}>
            {page?.series ? <Text variant="muted">{seriesPlaceLabel(page.series.track.name, page.series.position)}</Text> : null}
            <Text variant={longTitle(book.title) ? "section" : "display"} accessibilityRole="header">{book.title}</Text>
            <AuthorNames author={book.author} variant="body" plain />
            {facts ? <Text variant="muted">{facts}</Text> : null}
          </View>
        </View>

        {!page ? <ActivityIndicator color={colors.mutedForeground} /> : (
          <>
            {saveError && <Notice tone="error" message={saveError} />}
            <View style={styles.top}>
              <ShelfAction copy={copy} busy={busy} onMain={() => toShelf(copy ? "STARTED" : "NOT_STARTED")} onChoose={() => setSheet("shelf")} />
              <Facts rating={page.rating} tags={tags} />
            </View>
            <Circles circles={circles} me={me} />
            <AboutBook description={page.description} genres={page.genres} />
            <Friends friends={page.friends} inCircle={inCircle} onStartCircle={canStartCircle ? startCircle : undefined} />
            <WhatItsLike tags={tags} />
            <Reviews rating={page.rating} data={reviews} onSeeAll={() => router.push(`/books/${page.key}/reviews` as never)} />
            {page.series && page.series.track.entries.length > 1 && (
              <SeriesSection track={page.series.track} workId={page.workId} position={page.series.position} cover={book.coverUrl} refreshKey={bookPageKey(key)} />
            )}
            {similar && similar.books.length > 0 && (
              <Block title="Readers also liked">
                <CoverShelf books={similar.books.map((b, i) => ({ key: b.workKey ?? b.pageWorkId ?? String(i), title: b.title, author: b.author, coverUrl: b.coverUrl }))} onPress={(i) => openBookPage(similar.books[i])} />
              </Block>
            )}
            <ListGroup flat>
              {lead && <ListRow label={`More by ${lead}`} onPress={() => router.push(authorPath(lead) as never)} />}
              <ListRow label="Editions and details" value={page.editionCount ? page.editionCount.toLocaleString("en-GB") : undefined} onPress={() => setSheet("details")} />
              <ListRow label="Report a problem" onPress={() => setSheet("report")} />
            </ListGroup>
          </>
        )}
      </View>
      {sheet && page && <BookSheet kind={sheet} page={page} onKind={setSheet} onClose={() => setSheet(null)} onShelf={toShelf} onStartCircle={startCircle} />}
    </Screen>
  );
}

const styles = StyleSheet.create({
  // Closer to the header than a screen with its own title.
  page: { gap: 40, marginTop: -16 },
  // The button and the facts go with the title over them.
  top: { gap: 24, marginTop: -16 },
  noCover: { width: 128, height: 192, borderRadius: 4 },
  hero: { flexDirection: "row", gap: 16, alignItems: "flex-end" },
  heroText: { flex: 1, gap: 4 },
  more: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
});
