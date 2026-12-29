import { useRef, type ReactNode } from "react";
import { Pressable, ScrollView, StyleSheet, View, type ScrollViewInstance } from "react-native";
import { BookCover } from "@/components/books/BookCover";
import { Divider, SectionHeading } from "@/components/ui/Section";
import { Text } from "@/components/ui/Text";
import { useTheme } from "@/lib/theme";

// One section of a book's page: a hairline, its heading, then what's in it.
export function Block({ title, total, onSeeAll, action, gap = 12, children }: { title: string; total?: number; onSeeAll?: () => void; action?: ReactNode; gap?: number; children: ReactNode }) {
  return (
    <View style={{ gap: 24 }}>
      <Divider />
      <View style={{ gap }}>
        <SectionHeading title={title} total={total} onSeeAll={onSeeAll} action={action} />
        {children}
      </View>
    </View>
  );
}

export const TILE = 132;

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
  const { fonts } = useTheme();
  return (
    <Pressable accessibilityRole={onPress ? "link" : undefined} accessibilityLabel={label} disabled={!onPress} onPress={onPress} style={({ pressed }) => [styles.tile, pressed && { opacity: 0.8 }]}>
      <BookCover book={{ title: book.title, author: book.author, coverImage: book.coverUrl }} width={TILE} />
      <Text numberOfLines={2} style={{ fontSize: 14, lineHeight: 18, fontFamily: fonts.sansMedium }}>{book.title}</Text>
      <Text variant="small" numberOfLines={1}>{note}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  bleed: { marginHorizontal: -16 },
  strip: { paddingHorizontal: 16, gap: GAP },
  tile: { width: TILE, gap: 6 },
});
