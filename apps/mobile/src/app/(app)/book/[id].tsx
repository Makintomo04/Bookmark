import { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, TextInput, View } from "react-native";
import { Stack, router, useLocalSearchParams } from "expo-router";
import useSWR from "swr";
import { DEFAULT_COLOUR } from "@bookmark/shared/profile";
import { LENGTH_MAX, NEARLY_FINISHED_PERCENT, PERCENT_QUICK_ADDS, QUICK_ADDS, entersPercent, formatMinutes, formatStoppedAt, parseLength, percentToPosition, progressPercent, progressScale } from "@bookmark/shared/progress";
import { draftOf, hasReviewChanges, keepEdits, reviewChanges } from "@bookmark/shared/reviewDraft";
import { spiceAskable, type SpiceLevel, type TagAggregate } from "@bookmark/shared/workTags";
import { seriesPlaceLabel } from "@bookmark/shared/series";
import { typeScale } from "@bookmark/shared/tokens";
import { AuthorNames } from "@/components/authors/AuthorNames";
import { BookCover } from "@/components/books/BookCover";
import { CatchMeUp } from "@/components/books/CatchMeUp";
import { CopyLength, LENGTH_QUESTION } from "@/components/books/CopyLength";
import { ReadHistory } from "@/components/books/ReadHistory";
import { ReadsLikeLine, ReadsLikePicker, type ReadsLikeValue } from "@/components/books/ReadsLike";
import { SpiceLine, SpicePicker } from "@/components/books/Spice";
import { StarRating } from "@/components/books/StarRating";
import { FollowSeries } from "@/components/series/FollowSeries";
import { SeriesSection } from "@/components/series/SeriesSection";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Notice } from "@/components/ui/Notice";
import { Screen } from "@/components/ui/Screen";
import { Segmented } from "@/components/ui/Segmented";
import { Switch } from "@/components/ui/Switch";
import { Text } from "@/components/ui/Text";
import { TextField } from "@/components/ui/TextField";
import { ApiError, api } from "@/lib/api";
import { OfflineError } from "@/lib/connection";
import { OfflineNote } from "@/components/library/OfflineNote";
import { goBack } from "@/lib/navigation";
import { hasBookPage, openBookPage } from "@/lib/bookPage";
import { paceText } from "@/lib/pace";
import { bookSeriesKey, type BookSeries } from "@/lib/series";
import { formatDay, saveBook, useBook, useCopyLength, type Book, type BookAction, type BookRead } from "@/lib/books";
import { useTheme } from "@/lib/theme";

// The book page: what the web's BookUpdateModal does, as a screen. Start a book, log progress, finish,
// pause or stop it, rate and review it, report its spice, and see and fix its reads. Moods and warnings,
// sending it to a friend and its reading circles follow in the port.

const REVIEW_MAX = 2000;
const plural = (n: number, word: string) => `${n.toLocaleString("en-GB")} ${n === 1 ? word : `${word}s`}`;
const clamp = (n: number, max: number) => Math.max(0, Math.min(max, n));

const TITLES: Record<Book["status"], [string, string]> = {
  NOT_STARTED: ["Start reading", "Start listening"],
  STARTED: ["Update progress", "Update progress"],
  PAUSED: ["Paused", "Paused"],
  COMPLETED: ["Rating and review", "Rating and review"],
  DNF: ["Did not finish", "Did not finish"],
  NOT_INTERESTED: ["Will not read", "Will not read"],
};

export default function BookPage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  // This one book (with whether it's a re-read), not the whole shelf.
  const { data: book, isLoading, isValidating } = useBook(id);
  const { colors } = useTheme();

  // A book kept on the phone (BOO-105) shows straight away, and offline it's all there is.
  if (isLoading && !book) return <Screen><ActivityIndicator color={colors.mutedForeground} /></Screen>;
  if (!book) {
    return (
      <Screen>
        <Text variant="display">Book not found</Text>
        <Text variant="muted">It may have been removed from your shelf.</Text>
        <Button title="Back to your library" variant="outline" onPress={() => goBack()} />
      </Screen>
    );
  }
  return <BookEditor key={book.id} book={book} checking={isValidating} />;
}

function BookEditor({ book, checking }: { book: Book & { rereading?: boolean }; checking: boolean }) {
  const { colors, on, radii, fonts, shadows } = useTheme();
  const { data: user } = useSWR<{ favColour: string | null }>("/api/user");
  const { data: reads, mutate: mutateReads } = useSWR<BookRead[]>(`/api/books/${book.id}/reads`);
  const { data: tags, mutate: tagsMutate } = useSWR<TagAggregate>(`/api/works/tags?bookId=${book.id}`);
  const accent = user?.favColour || DEFAULT_COLOUR;

  const { unit, total: listed, current: startPage } = progressScale(book);
  const onMinutes = unit === "MINUTES";
  const fmt = (n: number) => (onMinutes ? formatMinutes(n) : String(n));
  const hasPageCount = listed > 0;
  // Kindle readers type a percent instead of a page (Book.logsPercent remembers it, on web too); a book
  // with no length can only take one. pageInput then holds the percent (0-100).
  const [inPercent, setInPercent] = useState(entersPercent(book));
  const percentMode = inPercent || !hasPageCount;
  // In a reading circle a page only counts against the reader's own copy, so an unchecked length is asked for, and
  // until it's typed there's nothing to measure the page (or a starting percent) against.
  const { data: copyLength, isLoading: lengthLoading } = useCopyLength(book.id);
  const [ownLength, setOwnLength] = useState("");
  const askLength = !!copyLength?.needed && !percentMode;
  const typedLength = askLength ? parseLength(ownLength, unit) : null;
  const noLength = askLength && !typedLength;
  const pages = typedLength ?? listed;
  const guessed = !!copyLength?.needed && book.currentPercent == null && startPage > 0;
  const max = percentMode ? 100 : noLength ? LENGTH_MAX : pages;
  const startValue = !percentMode ? startPage : guessed ? 0 : Math.round(progressPercent(book));

  const [pageInput, setPageInput] = useState(String(startValue));
  const [pageFocused, setPageFocused] = useState(false);
  const [finished, setFinished] = useState(false);
  const [stopping, setStopping] = useState(false);
  const [pageBeforeFinish, setPageBeforeFinish] = useState<number | null>(null);
  const [showStartPage, setShowStartPage] = useState(false);
  // The rating and review being edited, and the saved ones they're compared with. The page can open on a cached
  // copy, so the fields wait for the first check with the server.
  const [draft, setDraft] = useState(() => draftOf(book));
  const [savedReview, setSavedReview] = useState(() => draftOf(book));
  const [reviewReady, setReviewReady] = useState(!checking);
  const { rating, review, reviewSpoiler, reviewPrivate } = draft;
  // Spice, pace, story focus and cliffhanger: reported here; moods and warnings are kept as they are,
  // since this screen doesn't edit them yet.
  const [spice, setSpice] = useState<SpiceLevel | null>(null);
  const [readsLike, setReadsLike] = useState<ReadsLikeValue>({ pace: null, focus: null, cliffhanger: null });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // The saved place changed (a save here, or on another device): start again from it.
  useEffect(() => {
    const percent = entersPercent(book);
    setInPercent(percent);
    setPageInput(String(percent ? Math.round(progressPercent(book)) : startPage));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [startPage, book.currentPercent, book.logsPercent]);
  useEffect(() => {
    setSpice(tags?.mine?.spice ?? null);
    setReadsLike({ pace: tags?.mine?.pace ?? null, focus: tags?.mine?.focus ?? null, cliffhanger: tags?.mine?.cliffhanger ?? null });
  }, [tags]);
  // The saved copy arrived, or a read's rating was fixed in the history below: what the reader hasn't touched follows it.
  useEffect(() => {
    const now = draftOf(book);
    setDraft((d) => keepEdits(d, savedReview, now));
    setSavedReview(now);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [book.rating, book.review, book.reviewSpoiler, book.reviewPrivate]);
  useEffect(() => { if (!checking) setReviewReady(true); }, [checking]);

  // Logs in percent, but the percent on screen came from a length nobody has checked: they say it themselves.
  useEffect(() => {
    if (guessed && inPercent) setPageInput("0");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [guessed]);

  const status = book.status;
  const typed = parseInt(pageInput, 10);
  const isOverTotal = !percentMode && !noLength && !isNaN(typed) && typed > pages;
  // `value` is what's typed; `page` is always the place on the book's own scale.
  const value = isNaN(typed) ? startValue : clamp(typed, max);
  const page = percentMode ? percentToPosition(value, pages) : value;
  const delta = value - startValue;
  const progress = percentMode ? value : Math.round(progressPercent({ ...book, ...(onMinutes ? { audioMinutes: pages } : { pages }), currentPercent: null, ...at(page) }));
  const isActive = status === "STARTED" || status === "PAUSED";
  const isClosed = status === "COMPLETED" || status === "DNF";
  const reviewChanged = hasReviewChanges(draft, savedReview);
  // Spice is only asked of a reader who finished a book it applies to (the server holds the same line).
  const canReportSpice = (status === "COMPLETED" || finished) && spiceAskable(tags, tags?.mine?.warnings ?? []);
  const spiceChanged = canReportSpice && spice !== (tags?.mine?.spice ?? null);
  // Pace and story focus are asked wherever the review is; the cliffhanger only of a reader who finished.
  const canReportCliffhanger = status === "COMPLETED" || finished;
  const readsLikeChanged = readsLike.pace !== (tags?.mine?.pace ?? null) || readsLike.focus !== (tags?.mine?.focus ?? null)
    || (canReportCliffhanger && readsLike.cliffhanger !== (tags?.mine?.cliffhanger ?? null));
  const tagsChanged = spiceChanged || readsLikeChanged;
  const modeChanged = hasPageCount && inPercent !== entersPercent(book);
  // A length given on its own counts: it settles where the page they're already on is.
  const hasChanges = isActive ? delta !== 0 || modeChanged || !!typedLength || finished || stopping : isClosed ? reviewChanged || tagsChanged : false;
  const canSave = !saving && !lengthLoading && (status === "NOT_STARTED" || status === "PAUSED" || hasChanges);
  function at(n: number) { return onMinutes ? { currentMinute: n } : { currentPage: n }; }
  // Where the reader is, as the API takes it: a percent (and the choice to keep logging one), or a position.
  const place = () => (percentMode
    ? { currentPercent: value, ...(hasPageCount && { logsPercent: true }) }
    : { ...at(page), ...(book.logsPercent && { logsPercent: false }), ...(typedLength && { copyLength: typedLength }) });
  const setPage = (n: number) => setPageInput(String(clamp(n, max)));

  // Switching keeps the reader's place: 111 of 300 becomes 37%, and back.
  const changeMode = (mode: "unit" | "percent") => {
    const toPercent = mode === "percent";
    if (toPercent === inPercent) return;
    // No honest percent to carry over from an unchecked length: they say it themselves.
    setPageInput(String(!toPercent ? page : guessed && !typedLength ? 0 : progress));
    setInPercent(toPercent);
  };

  const toggleFinished = () => {
    if (!finished) {
      setPageBeforeFinish(value);
      setPageInput(String(percentMode ? 100 : pages));
    } else {
      setPageInput(String(pageBeforeFinish ?? startValue));
      setPageBeforeFinish(null);
    }
    setFinished(!finished);
    setStopping(false);
  };

  const toggleStopping = () => {
    if (finished) {
      setPageInput(String(pageBeforeFinish ?? startValue));
      setPageBeforeFinish(null);
      setFinished(false);
    }
    setStopping(!stopping);
  };

  const run = async (payload: { action: BookAction } & Record<string, unknown>) => {
    setSaving(true);
    setError(null);
    try {
      // Progress logged offline is kept on the phone and sent later (`queued`); the Library shows it waiting.
      const { queued } = await saveBook({ id: book.id, ...payload });
      if (queued) return goBack();
      // After the shelf change, so a book just finished counts as finished for its spice and cliffhanger.
      if (tagsChanged) {
        try {
          await api.put("/api/works/tags", {
            bookId: book.id, moods: tags?.mine?.moods ?? [], warnings: tags?.mine?.warnings ?? [],
            ...(spiceChanged && { spice }),
            pace: readsLike.pace, focus: readsLike.focus,
            ...(canReportCliffhanger && { cliffhanger: readsLike.cliffhanger }),
          });
          void tagsMutate();
        } catch (e) {
          setError(e instanceof ApiError ? e.message : "Saved, but your tags for this book didn't save. Try again.");
          setSaving(false);
          return;
        }
      }
      goBack();
    } catch (e) {
      setError(
        e instanceof OfflineError ? "This change needs a connection. Try again when you're back online."
        : e instanceof ApiError ? e.message
        : "Couldn't save. Check your connection and try again.",
      );
      setSaving(false);
    }
  };

  const save = () => {
    if (!canSave) return;
    // Finishing needs neither: a finished book is 100% of any copy.
    if ((isActive || status === "NOT_STARTED") && !finished && !stopping) {
      if (noLength && (page > 0 || ownLength.trim())) return setError(LENGTH_QUESTION[unit]);
      if (askLength && isOverTotal) return setError(onMinutes ? "That's longer than your audiobook runs." : "That's past the last page of your copy.");
      if (percentMode && guessed && value === 0) return setError("How far through are you, in percent?");
    }
    // Only what changed: the rest of the saved review is left alone.
    const ratingAndReview = reviewChanges(draft, savedReview);
    if (status === "NOT_STARTED") return run({ action: "start", ...place() });
    if (isActive && finished) return run({ action: "complete", ...ratingAndReview });
    if (isActive && stopping) return run({ action: "dnf", ...place(), ...ratingAndReview });
    if (status === "STARTED") return run({ action: "progress", ...place() });
    if (status === "PAUSED") return run({ action: "resume", ...place() });
    return run({ action: "rate", ...ratingAndReview });
  };

  // The server works it out (restarted, or an earlier copy on Finished); an older one says only timesRead.
  const rereading = status === "STARTED" && (book.rereading ?? book.timesRead > 0);
  const meta = status === "STARTED" && book.startedAt ? `${rereading ? "Rereading since" : "Started"} ${formatDay(book.startedAt)}`
    : status === "COMPLETED" && book.completedAt ? `Finished ${formatDay(book.completedAt)}`
    : status === "PAUSED" ? `Paused${book.stoppedAt ? ` since ${formatDay(book.stoppedAt)}` : ""}`
    : status === "DNF" ? `${formatStoppedAt(book)}${hasPageCount ? ` of ${fmt(pages)}` : ""}${book.stoppedAt ? ` on ${formatDay(book.stoppedAt)}` : ""}`
    : status === "NOT_STARTED" ? "On your Want to read shelf"
    : status === "NOT_INTERESTED" ? "On your Will not read shelf. Only you can see it." : "";

  const deltaText = !isActive || delta === 0 ? ""
    : percentMode ? `${Math.abs(delta)}% ${delta > 0 ? "since" : "back from"} your last update`
    : delta > 0 ? `${onMinutes ? formatMinutes(delta) : plural(delta, "page")} since your last update`
    : `${onMinutes ? formatMinutes(-delta) : plural(-delta, "page")} back from your last update`;
  const pace = finished || noLength ? "" : paceText(book, page, pages);

  const primaryLabel = status === "NOT_STARTED" ? (onMinutes ? "Start listening" : "Start reading")
    : isClosed ? "Save"
    : finished ? "Mark as finished"
    : stopping ? "Mark as did not finish"
    : status === "PAUSED" ? (onMinutes ? "Resume listening" : "Resume reading")
    : "Save progress";
  const showPrimary = status !== "NOT_INTERESTED" && (!isClosed || hasChanges);

  const pageField = (
    <TextInput
      value={pageInput}
      onChangeText={(t) => setPageInput(t.replace(/\D/g, "").slice(0, percentMode ? 3 : 5))}
      onFocus={() => setPageFocused(true)}
      onBlur={() => { setPageFocused(false); setPageInput(String(value)); }}
      keyboardType="number-pad"
      returnKeyType="done"
      // Off once the tap has selected the number: Android selects again at the field's next layout, which the first
      // digit sets off, so the second digit would replace it.
      selectTextOnFocus={!pageFocused}
      editable={!saving && !finished}
      accessibilityLabel={percentMode ? "Percent read" : onMinutes ? "Minutes listened" : "Current page"}
      // Sized to its digits, like the web's, so "of 476" sits right beside it.
      style={[styles.bigNumber, { width: Math.max(56, (pageInput.length || 1) * 25 + 12), color: colors.foreground, borderBottomColor: on.card.input, fontFamily: fonts.display }]}
    />
  );

  // Only a book with a length can switch: without one there's no page to type.
  const modeToggle = hasPageCount && (
    <View style={{ width: 132 }}>
      <Segmented
        options={[{ value: "unit", label: onMinutes ? "Min" : "Page" }, { value: "percent", label: "%" }]}
        value={inPercent ? "percent" : "unit"}
        onChange={changeMode}
        disabled={saving || finished}
      />
    </View>
  );
  // "% · page 111 of 300" beside a percent, "of 300" beside a page.
  const besideNumber = percentMode
    ? `%${hasPageCount ? ` · ${onMinutes ? `${formatMinutes(page)} of ${formatMinutes(pages)}` : `page ${page} of ${pages}`}` : ""}`
    : noLength ? (onMinutes ? `min · ${formatMinutes(page)}` : "")
    : onMinutes ? `min · ${formatMinutes(page)} of ${formatMinutes(pages)}` : `of ${pages}`;
  const lengthField = askLength && !finished && (
    <CopyLength unit={unit} listed={listed} value={ownLength} onChange={setOwnLength} onUsePercent={() => changeMode("percent")} disabled={saving} />
  );

  return (
    <Screen>
      <Stack.Screen options={{ title: TITLES[status][onMinutes ? 1 : 0] }} />
      <View style={styles.bookRow}>
        <BookCover lift book={book} width={96} />
        <View style={{ flex: 1, gap: 4 }}>
          <Text variant="section">{book.title}</Text>
          <AuthorNames author={book.author} />
          {meta ? <Text variant="muted">{meta}</Text> : null}
          <BookSeriesPlace bookId={book.id} />
          <View style={styles.bookLinks}>
            {hasBookPage(book) && <Button title="About this book" variant="outline" size="sm" onPress={() => openBookPage(book)} />}
            <Button title="Edit details" variant="outline" size="sm" disabled={saving} onPress={() => router.push(`/book/edit/${book.id}`)} />
          </View>
        </View>
      </View>

      <OfflineNote savedKey={`/api/books/${book.id}`} book />
      {error && <Notice tone="error" message={error} />}

      {/* Coming back to a book (or starting the next in a series): the recap offer comes first. */}
      {(isActive || status === "NOT_STARTED") && !finished && !stopping && <CatchMeUp bookId={book.id} />}

      {/* What other readers say, for anyone who hasn't given their own answer yet. */}
      {!isClosed && !finished && !stopping && <ReadsLikeLine tags={tags} />}
      {!isClosed && !finished && !stopping && tags?.spiceApplies && <SpiceLine spice={tags.spice} />}

      {status === "NOT_STARTED" && (
        showStartPage ? (
          <Card style={{ gap: 16 }}>
            <View style={styles.labelRow}>
              <Text variant="label">{percentMode ? "How far you are" : onMinutes ? "Minutes listened so far" : "Current page"}</Text>
              {modeToggle}
            </View>
            <View style={styles.numberRow}>{pageField}<Text variant="muted">{percentMode || noLength ? besideNumber : `of ${fmt(pages)}`}</Text></View>
            {lengthField}
            {isOverTotal && <Text variant="muted">{onMinutes ? `This audiobook runs ${formatMinutes(pages)}.` : `This book has ${pages} pages.`}</Text>}
          </Card>
        ) : (
          <View style={{ gap: 4, alignItems: "flex-start" }}>
            <Text variant="muted">{onMinutes ? "Starts from the beginning." : "Starts from the first page."}</Text>
            <Button variant="link" title={onMinutes || percentMode ? "Partway through? Set how far you are" : "Partway through? Set your page"} onPress={() => setShowStartPage(true)} />
          </View>
        )
      )}

      {/* What the screen is for: where you are in it. */}
      {isActive && (
        <Card style={{ gap: 16 }}>
          <View style={styles.labelRow}>
            <Text variant="label">{percentMode ? "You're at" : onMinutes ? "You've listened for" : "You're on page"}</Text>
            {modeToggle}
          </View>
          <View style={[styles.numberRow, { justifyContent: "space-between" }]}>
            <View style={[styles.numberRow, { flexShrink: 1 }]}>
              {pageField}
              <Text style={{ color: on.card.mutedForeground, flexShrink: 1 }}>{besideNumber}</Text>
            </View>
            {!percentMode && !noLength && <Text variant="lead">{progress}%</Text>}
          </View>
          {lengthField}
          {!noLength && (
            <View style={[styles.track, { backgroundColor: on.card.well, boxShadow: shadows.well }]}>
              <View style={[styles.fill, { width: `${progress}%`, backgroundColor: accent }]} />
            </View>
          )}
          {isOverTotal && <Text variant="muted">{onMinutes ? `This audiobook runs ${formatMinutes(pages)}.` : `This book has ${pages} pages.`}</Text>}
          <View style={styles.quickRow}>
            {(percentMode ? PERCENT_QUICK_ADDS : QUICK_ADDS[unit]).map((n) => (
              <Pressable
                key={n}
                accessibilityRole="button"
                accessibilityLabel={`Add ${n} ${percentMode ? "percent" : onMinutes ? "minutes" : "pages"}`}
                disabled={saving || finished || value >= max}
                onPress={() => setPage(value + n)}
                style={({ pressed }) => [styles.quick, { borderRadius: radii.md, borderColor: on.card.input, backgroundColor: pressed ? on.card.muted : "transparent" }, (finished || value >= max) && { opacity: 0.5 }]}
              >
                <Text strong>+{n}{percentMode ? "%" : ""}</Text>
              </Pressable>
            ))}
          </View>
          {deltaText ? <Text variant="muted" accessibilityLiveRegion="polite">{deltaText}</Text> : null}
          {pace ? <Text variant="muted">{pace}</Text> : null}
          {/* Kindle books often end in acknowledgements and a preview of the next book, from about 97%. */}
          {(value === max || (percentMode && value >= NEARLY_FINISHED_PERCENT)) && !finished && (
            <View style={{ alignItems: "flex-start" }}>
              <Text variant="muted">{value < max ? "Nearly there: the rest may be extras." : onMinutes || percentMode ? "That's the end." : "That's the last page."}</Text>
              <Button title="Mark it as finished" variant="link" onPress={toggleFinished} />
            </View>
          )}
          {!hasPageCount && (
            <View style={{ alignItems: "flex-start" }}>
              <Text variant="muted">Its pages aren{"\u2019"}t in your stats yet.</Text>
              <Button title="Add a page count" variant="link" onPress={() => router.push(`/book/edit/${book.id}`)} />
            </View>
          )}
          {!stopping && (
            <View style={[styles.switchRow, styles.finish, { borderTopColor: on.card.border }]}>
              <Text strong>I finished it</Text>
              <Switch value={finished} onValueChange={toggleFinished} disabled={saving} accessibilityLabel="I finished it" />
            </View>
          )}
        </Card>
      )}

      {isActive && !finished && stopping && (
        <View style={{ gap: 4 }}>
          <Text>Stopping at {percentMode ? `${value}%` : `${onMinutes ? formatMinutes(page) : `page ${page}`}${noLength ? "" : ` of ${fmt(pages)}`}`}.</Text>
          <Button variant="ghost" title="Keep reading" onPress={toggleStopping} disabled={saving} />
        </View>
      )}

      {(isClosed || finished || stopping) && (
        <Card style={{ gap: 24 }}>
          <View style={{ gap: 8 }}>
            <Text variant="label">Rating <Text variant="muted">· optional</Text></Text>
            <StarRating value={rating} onChange={(next) => setDraft((d) => ({ ...d, rating: next }))} disabled={saving || !reviewReady} label="Your rating" />
          </View>
          <View style={{ gap: 8 }}>
            <TextField
              label="Review · optional"
              value={review}
              onChangeText={(t) => setDraft((d) => ({ ...d, review: t.slice(0, REVIEW_MAX) }))}
              placeholder="What did you think?"
              multiline
              textAlignVertical="top"
              editable={!saving && reviewReady}
              style={{ minHeight: 120, paddingTop: 12 }}
            />
            <View style={styles.switchRow}>
              <Text>Contains spoilers</Text>
              <Switch value={reviewSpoiler} onValueChange={(next) => setDraft((d) => ({ ...d, reviewSpoiler: next }))} disabled={saving || !reviewReady} accessibilityLabel="Contains spoilers" />
            </View>
            <View style={styles.switchRow}>
              <Text>Only me</Text>
              <Switch value={reviewPrivate} onValueChange={(next) => setDraft((d) => ({ ...d, reviewPrivate: next }))} disabled={saving || !reviewReady} accessibilityLabel="Only me" />
            </View>
          </View>
          <ReadsLikePicker value={readsLike} onChange={setReadsLike} canReportCliffhanger={canReportCliffhanger} disabled={saving} />
          {canReportSpice && <SpicePicker value={spice} onChange={setSpice} disabled={saving} />}
        </Card>
      )}

      {/* Right under what it saves, ahead of the rarer things to do with a book. */}
      <View style={{ gap: 12 }}>
        {showPrimary && <Button title={primaryLabel} loading={saving} disabled={!canSave} onPress={save} />}
        {isClosed && <Button title="Read again" variant="outline" disabled={saving} onPress={() => run({ action: "restart" })} />}
        {(status === "DNF" || status === "NOT_INTERESTED") && <Button title="Move to Want to read" variant="outline" disabled={saving} onPress={() => run({ action: "wantToRead" })} />}
        {status === "NOT_STARTED" && <Button title="Move to Will not read" variant="ghost" disabled={saving} onPress={() => run({ action: "notInterested" })} />}
      </View>

      {isActive && !finished && !stopping && (
        <View style={styles.links}>
          {status === "STARTED" && <Button variant="ghost" title="Pause this book" disabled={saving} onPress={() => run({ action: "pause", ...place() })} />}
          <Button variant="ghost" title={"I’m not going to finish it"} disabled={saving} onPress={toggleStopping} />
        </View>
      )}

      {/* Every read, so even a single read's dates can be put right. */}
      {reads && <ReadHistory bookId={book.id} bookStatus={status} reads={reads} onChange={(next) => void mutateReads(next, { revalidate: false })} />}

      <BookSeriesSection bookId={book.id} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  bookRow: { flexDirection: "row", gap: 16, alignItems: "flex-start" },
  bookLinks: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 8 },
  numberRow: { flexDirection: "row", alignItems: "baseline", gap: 12 },
  labelRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 },
  bigNumber: { fontSize: typeScale.hero.size, minWidth: 64, borderBottomWidth: 2, paddingHorizontal: 4, paddingVertical: 0 },
  track: { height: 8, borderRadius: 4, overflow: "hidden" },
  fill: { height: 8, borderRadius: 4 },
  quickRow: { flexDirection: "row", gap: 8 },
  quick: { minWidth: 56, minHeight: 48, borderWidth: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 12 },
  switchRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", minHeight: 44 },
  finish: { borderTopWidth: StyleSheet.hairlineWidth, paddingTop: 16 },
  links: { flexDirection: "row", flexWrap: "wrap", gap: 16 },
});

// "Book 2 of The Empyrean" under the title. Nothing when the book isn't in a series.
function BookSeriesPlace({ bookId }: { bookId: string }) {
  const { data } = useSWR<BookSeries>(bookSeriesKey(bookId));
  const series = data?.series;
  if (!series) return null;
  return <Text variant="small">{seriesPlaceLabel(series.name, series.position)}</Text>;
}

// "In this series": the series' books in order and Follow series (one request, shared with the line above).
// A server from before the section sends no books, so it falls back to Follow series alone.
function BookSeriesSection({ bookId }: { bookId: string }) {
  const { data } = useSWR<BookSeries>(bookSeriesKey(bookId));
  const series = data?.series;
  if (!series) return null;
  if (!series.track) return <FollowSeries name={series.name} author={series.author} following={series.isFollowing} refreshKey={bookSeriesKey(bookId)} />;
  return <SeriesSection track={series.track} workId={series.workId ?? null} position={series.position} refreshKey={bookSeriesKey(bookId)} />;
}
