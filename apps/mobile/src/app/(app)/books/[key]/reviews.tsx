import { ActivityIndicator, FlatList, StyleSheet, View } from "react-native";
import { useLocalSearchParams } from "expo-router";
import useSWRInfinite from "swr/infinite";
import { ReviewRow } from "@/components/bookPage/Reviews";
import { Button } from "@/components/ui/Button";
import { Notice } from "@/components/ui/Notice";
import { Text } from "@/components/ui/Text";
// Its own fetcher: see the shelf screen (swr/infinite may not see the app's SWRConfig).
import { fetcher } from "@/lib/api";
import { bookReviewsKey, type BookReviews } from "@/lib/bookPage";
import { useTheme } from "@/lib/theme";

// Every review of a book the reader may see, ten at a time as the list scrolls: their own first, then people they
// follow, then everyone else. The book's page shows the first few; this is its See all, and where one is reported.
export default function BookReviewsScreen() {
  const { key = "" } = useLocalSearchParams<{ key: string }>();
  const { colors } = useTheme();
  const { data, error, isLoading, isValidating, size, setSize, mutate } = useSWRInfinite<BookReviews>((index, previous: BookReviews | null) => {
    if (previous && previous.nextOffset === null) return null;
    return bookReviewsKey(key, previous?.nextOffset ?? 0);
  }, fetcher);
  // A review posted between pages can push one onto the next: show it once.
  const seen = new Set<string>();
  const reviews = (data ?? []).flatMap((p) => p.reviews).filter((r) => !seen.has(r.id) && !!seen.add(r.id));
  const total = data?.[0]?.total;
  const more = data?.[data.length - 1]?.nextOffset != null;

  return (
    <View style={[styles.fill, { backgroundColor: colors.background }]}>
      <FlatList
        data={reviews}
        keyExtractor={(r) => r.id}
        contentContainerStyle={styles.content}
        ItemSeparatorComponent={() => <View style={{ height: 16 }} />}
        ListHeaderComponent={total ? <Text variant="muted" style={{ marginBottom: 16 }}>{total === 1 ? "1 review" : `${total.toLocaleString("en-GB")} reviews`}</Text> : undefined}
        ListEmptyComponent={isLoading ? <ActivityIndicator color={colors.mutedForeground} /> : error ? (
          <View style={{ gap: 8 }}>
            <Notice tone="error" message="We couldn't load these reviews. Check your connection." />
            <Button title="Try again" variant="outline" onPress={() => mutate()} />
          </View>
        ) : <Text variant="muted">No reviews yet.</Text>}
        ListFooterComponent={isValidating && !!data && size > data.length ? <ActivityIndicator color={colors.mutedForeground} style={{ marginTop: 16 }} /> : undefined}
        onEndReachedThreshold={0.6}
        onEndReached={() => { if (more && !isValidating) void setSize(size + 1); }}
        renderItem={({ item }) => <ReviewRow review={item} report />}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  content: { width: "100%", maxWidth: 720, alignSelf: "center", paddingHorizontal: 16, paddingTop: 16, paddingBottom: 40 },
});
