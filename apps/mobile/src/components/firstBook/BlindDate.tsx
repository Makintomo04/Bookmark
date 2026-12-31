import { useState } from "react";
import { AccessibilityInfo, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { Bookmark, Check, Library } from "lucide-react-native";
import { BLIND_ROW, type BlindBook } from "@bookmark/shared/blindDate";
import { Board } from "@/components/auth/ShelfRow";
import { ContentWarnings } from "@/components/bookPage/ContentWarnings";
import { ShelfSheet } from "@/components/bookPage/BookSheet";
import { ShelfAction } from "@/components/bookPage/ShelfAction";
import { Avatar } from "@/components/profile/Avatar";
import { Button } from "@/components/ui/Button";
import { Notice } from "@/components/ui/Notice";
import { Text } from "@/components/ui/Text";
import { ApiError } from "@/lib/api";
import { saveBook } from "@/lib/books";
import { openBook, shelveBook, tileAction, useOnShelf, type QuickShelf, type ShelfCopy } from "@/lib/discover";
import { useTheme } from "@/lib/theme";
import { PARCEL_HEIGHT, PARCEL_WIDTH, Parcel } from "./Parcel";

// The blind books that open "Help me pick a book" (packages/shared/src/blindDate.ts): four in brown paper with only
// their themes on them, a book and a bit at a time. Open one for its cover, then start it or save it.
export function BlindDate({ books }: { books: BlindBook[] }) {
  const [row, setRow] = useState(0);
  // By book, so the ones already opened stay open, and one just started keeps its Undo, when a row comes round again.
  const [opened, setOpened] = useState<string[]>([]);
  const [started, setStarted] = useState<string[]>([]);
  const copyOf = useOnShelf(books.map((b) => b.book));
  const rows = Math.ceil(books.length / BLIND_ROW);
  const first = row * BLIND_ROW;
  const last = row === rows - 1;

  const turn = () => {
    const next = last ? 0 : row + 1;
    setRow(next);
    AccessibilityInfo.announceForAccessibility(`Row ${next + 1} of ${rows}`);
  };
  const open = ({ book }: BlindBook) => {
    setOpened((o) => [...o, book.key]);
    AccessibilityInfo.announceForAccessibility(`${book.title} by ${book.author}`);
  };

  return (
    <View style={{ gap: 20 }}>
      <View style={styles.raised}>
        <Ledge />
        {/* A new row starts from its first book, wherever the last one was scrolled to. */}
        <ScrollView key={row} horizontal showsHorizontalScrollIndicator={false} snapToInterval={PARCEL_WIDTH + GAP} decelerationRate="fast" style={styles.bleed} contentContainerStyle={styles.row}>
          {books.slice(first, first + BLIND_ROW).map((blind, i) => {
            const { key, bookId } = blind.book;
            return (
              <Blind
                key={key}
                blind={blind}
                place={i}
                open={opened.includes(key)}
                onOpen={() => open(blind)}
                copy={copyOf(first + i) ?? (bookId ? { bookId, status: "NOT_STARTED" } : null)}
                started={started.includes(key)}
                onStarted={(on) => setStarted((s) => (on ? [...s, key] : s.filter((k) => k !== key)))}
              />
            );
          })}
        </ScrollView>
      </View>
      {rows > 1 && (
        <View style={styles.more}>
          <Text variant="muted">{last ? "That’s all of them for now." : "None of these?"}</Text>
          <Button title={last ? "Back to the first" : "Four more"} variant="outline" size="sm" onPress={turn} />
        </View>
      )}
    </View>
  );
}

function Blind({ blind, place, open, onOpen, copy, started, onStarted }: {
  blind: BlindBook;
  place: number;
  open: boolean;
  onOpen: () => void;
  copy: ShelfCopy;
  // Started from here, off Want to read, so it can go back there.
  started: boolean;
  onStarted: (on: boolean) => void;
}) {
  const { colors, fonts } = useTheme();
  const { book, themes, from, note, person, source, warnings } = blind;
  const [busy, setBusy] = useState(false);
  const [choosing, setChoosing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const save = async (change: () => Promise<unknown>, failed: string) => {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      await change();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : failed);
    } finally {
      setBusy(false);
    }
  };
  const toShelf = (shelf: QuickShelf) => save(async () => {
    await shelveBook(book, copy, shelf);
    if (copy && shelf === "STARTED") onStarted(true);
  }, "Couldn't save that. Check your connection and try again.");
  const undo = () => copy && save(async () => {
    await saveBook({ id: copy.bookId, action: "wantToRead" });
    onStarted(false);
  }, "Couldn't undo that. Check your connection and try again.");

  const written = `${themes.join(", ")}${book.pages ? `. ${book.pages} pages` : ""}`;
  return (
    <View style={styles.item}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={open ? `${book.title} by ${book.author}. ${tileAction(book, copy)}` : `A book in brown paper: ${written}`}
        accessibilityHint={open ? undefined : "Opens it"}
        onPress={open ? () => openBook(book, copy) : onOpen}
      >
        <Parcel book={book} themes={themes} place={place} open={open} />
      </Pressable>

      <View style={styles.words}>
        {open ? (
          <>
            <Text numberOfLines={2} accessibilityRole="header" style={{ fontFamily: fonts.display, fontSize: 18, lineHeight: 23 }}>{book.title}</Text>
            <Text variant="muted" numberOfLines={1}>{book.author}{!!book.pages && `, ${book.pages.toLocaleString("en-GB")} pages`}</Text>
          </>
        ) : (
          <>
            <View style={styles.from}>
              {person ? <Avatar image={person.image} name={person.username} colour={person.favColour} size={MARK} /> : <SourceMark source={source} />}
              <Text numberOfLines={2} style={{ flex: 1, fontFamily: fonts.sansSemibold }}>{from}</Text>
            </View>
            <Text variant="muted" numberOfLines={1}>{note}</Text>
          </>
        )}
      </View>

      {!open ? (
        <Button title="Open it" variant="outline" accessibilityLabel={`Open it: ${themes.join(", ")}`} onPress={onOpen} style={styles.open} />
      ) : started ? (
        <View style={styles.started} accessibilityLiveRegion="polite">
          <Check size={18} color={colors.foreground} />
          <Text numberOfLines={1} style={{ flex: 1, fontFamily: fonts.sansMedium, fontSize: 15 }}>Now reading</Text>
          <Button title="Undo" variant="outline" size="sm" loading={busy} accessibilityLabel={`Undo starting ${book.title}`} onPress={undo} />
        </View>
      ) : (
        <ShelfAction copy={copy} busy={busy} onMain={() => toShelf(copy ? "STARTED" : "NOT_STARTED")} onChoose={() => setChoosing(true)} align="left" />
      )}
      {error && <Notice tone="error" message={error} />}
      {/* What readers have flagged, before anything is opened: going in blind shouldn't mean finding out the hard way. */}
      {warnings.length > 0 ? <ContentWarnings warnings={warnings} /> : <Text variant="muted">No content warnings yet</Text>}
      {choosing && <ShelfSheet book={book} copy={copy} onShelf={toShelf} onClose={() => setChoosing(false)} />}
    </View>
  );
}

function SourceMark({ source }: { source: BlindBook["source"] }) {
  const { colors } = useTheme();
  const team = source === "team";
  const ink = team ? colors.onBrand : colors.foreground;
  return (
    <View aria-hidden style={[styles.mark, { backgroundColor: team ? colors.brandFill : colors.muted }]}>
      {source === "genres" ? <Library size={15} color={ink} /> : <Bookmark size={15} color={ink} fill={team ? ink : "none"} />}
    </View>
  );
}

// The board they stand on, running off both edges.
const Ledge = () => <View aria-hidden style={styles.ledge}><Board /></View>;

export function BlindDateSkeleton() {
  const { colors, radii } = useTheme();
  const block = { backgroundColor: colors.muted, borderRadius: radii.sm };
  return (
    <View accessible accessibilityLabel="Loading blind dates" accessibilityState={{ busy: true }} style={styles.clip}>
      <Ledge />
      <View style={[styles.bleed, styles.row]}>
        {[0, 1].map((i) => (
          <View key={i} style={styles.item}>
            <View style={[block, { height: PARCEL_HEIGHT, borderRadius: 4 }]} />
            <View style={styles.words}>
              <View style={[block, { height: 18, width: 170 }]} />
              <View style={[block, { height: 14, width: 130, marginTop: 8 }]} />
            </View>
            <View style={[block, styles.open, { height: 48 }]} />
          </View>
        ))}
      </View>
    </View>
  );
}

const GUTTER = 16;
const GAP = 20;
// Room above the parcels for their shadow, which the row would cut off in a straight line; RISE takes some of it back.
const TOP = 18;
const RISE = 10;
const MARK = 28;

const styles = StyleSheet.create({
  bleed: { marginHorizontal: -GUTTER },
  raised: { marginTop: -RISE },
  clip: { overflow: "hidden", marginTop: -RISE, marginHorizontal: -GUTTER, paddingHorizontal: GUTTER },
  row: { flexDirection: "row", alignItems: "flex-start", gap: GAP, paddingHorizontal: GUTTER, paddingTop: TOP },
  ledge: { position: "absolute", left: -GUTTER, right: -GUTTER, top: TOP + PARCEL_HEIGHT },
  item: { width: PARCEL_WIDTH, gap: 12 },
  // As tall open as shut, so the button under it stays where it was pressed.
  words: { marginTop: 18, minHeight: 66, gap: 4 },
  from: { flexDirection: "row", alignItems: "center", gap: 8 },
  mark: { width: MARK, height: MARK, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  open: { minHeight: 48, borderRadius: 999 },
  started: { flexDirection: "row", alignItems: "center", gap: 8, minHeight: 48 },
  more: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 12 },
});
