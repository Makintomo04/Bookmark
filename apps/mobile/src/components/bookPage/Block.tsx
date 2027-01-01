import { useRef, type ReactNode } from "react";
import { Pressable, ScrollView, StyleSheet, View, type ScrollViewInstance } from "react-native";
import { BookCover } from "@/components/books/BookCover";
import { SectionHeading } from "@/components/ui/Section";
import { Text } from "@/components/ui/Text";
import { useTheme } from "@/lib/theme";

// One section of a book's page: its heading, then what's in it. The room between sections is what parts them.
export function Block({ title, total, onSeeAll, action, gap = 16, children }: { title: string; total?: number; onSeeAll?: () => void; action?: ReactNode; gap?: number; children: ReactNode }) {
  return (
    <View style={{ gap }}>
      <SectionHeading title={title} total={total} onSeeAll={onSeeAll} action={action} />
      {children}
    </View>
  );
}

export const TILE = 128;

const GAP = 12;

// A row of covers that runs off the edge of the screen, so it reads as one to swipe. `startAt` is the tile it opens on.
export function CoverStrip({ startAt = 0, children }: { startAt?: number; children: ReactNode }) {
  const row = useRef<ScrollViewInstance>(null);
  const placed = useRef(false);
  const place = () => {
    if (placed.current || startAt <= 0) return;
    placed.current = true;
    row.current?.scrollTo({ x: startAt * (TILE + GAP), animated: false });
  };
  return (
    <ScrollView ref={row} onContentSizeChange={place} horizontal showsHorizontalScrollIndicator={false} style={styles.bleed} contentContainerStyle={styles.strip}>
      {children}
    </ScrollView>
  );
}

export function CoverTile({ book, note, label, onPress }: {
  book: { title: string; author: string; coverUrl: string | null };
  note: string;
  label: string;
  // Left out for the page's own book.
  onPress?: () => void;
}) {
  const { shadows } = useTheme();
  return (
    <Pressable accessibilityRole={onPress ? "link" : undefined} accessibilityLabel={label} disabled={!onPress} onPress={onPress} style={({ pressed }) => [styles.tile, pressed && { opacity: 0.8 }]}>
      <View style={{ boxShadow: shadows.book }}><BookCover book={{ title: book.title, author: book.author, coverImage: book.coverUrl }} width={TILE} /></View>
      <View>
        <Text variant="label" numberOfLines={2}>{book.title}</Text>
        <Text variant="small" numberOfLines={1}>{note}</Text>
      </View>
    </Pressable>
  );
}

const LEDGE = { light: ["#ffffff", "#e3e6eb", "#c6ccd5"], dark: ["#66758e", "#46546a", "#2c3748"] } as const;

// Books to take down, standing on a shelf that runs off both sides of the phone (the web's .shelf-ledge). Covers alone:
// each one's label says what it is.
export function CoverShelf({ books, onPress }: { books: { key: string; title: string; author: string; coverUrl: string | null }[]; onPress: (index: number) => void }) {
  const { scheme, shadows } = useTheme();
  const [light, top, front] = LEDGE[scheme];
  return (
    <View style={styles.bleed}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.shelf}>
        {books.map((book, i) => (
          <Pressable key={book.key} accessibilityRole="link" accessibilityLabel={`${book.title} by ${book.author}`} onPress={() => onPress(i)} style={({ pressed }) => [{ boxShadow: shadows.book }, pressed && { transform: [{ translateY: -4 }] }]}>
            <BookCover book={{ title: book.title, author: book.author, coverImage: book.coverUrl }} width={104} style={styles.standing} />
          </Pressable>
        ))}
      </ScrollView>
      <View style={{ boxShadow: shadows.up }}>
        <View style={{ height: 1, backgroundColor: light }} />
        <View style={{ height: 7, backgroundColor: top }} />
        <View style={{ height: 12, backgroundColor: front }} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bleed: { marginHorizontal: -16 },
  strip: { paddingHorizontal: 16, gap: GAP },
  tile: { width: TILE, gap: 8 },
  shelf: { paddingHorizontal: 16, paddingTop: 8, gap: 16, alignItems: "flex-end" },
  standing: { borderRadius: 2 },
});
