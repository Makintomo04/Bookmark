import { useState } from "react";
import { readerName } from "@bookmark/shared/profile";
import { ActivityIndicator, FlatList, Pressable, RefreshControl, StyleSheet, View } from "react-native";
import { router } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import useSWR from "swr";
import { BookCover } from "@/components/books/BookCover";
import { StarRating } from "@/components/books/StarRating";
import { Avatar } from "@/components/profile/Avatar";
import { ReviewText } from "@/components/social/ReviewText";
import { ReportReview } from "@/components/social/ReportReview";
import { AppBar } from "@/components/ui/AppBar";
import { Button } from "@/components/ui/Button";
import { Notice } from "@/components/ui/Notice";
import { Text } from "@/components/ui/Text";
import { hasBookPage, openBookPage } from "@/lib/bookPage";
import { ACTIVITY_COPY, timeAgo, type Activity } from "@/lib/social";
import { useTheme } from "@/lib/theme";
import { StaffSeal } from "@/components/profile/StaffSeal";
import { PeopleYouMayKnow } from "@/components/social/PeopleYouMayKnow";

// What the people you follow are reading (the web's /feed): started, finished, rated and reviewed.
export default function Feed() {
  const { colors, fonts } = useTheme();
  // The first page only; paging back is still to do here.
  const { data, error, isLoading, mutate } = useSWR<{ activities: Activity[]; hasMore: boolean }>("/api/feed");
  const [refreshing, setRefreshing] = useState(false);
  const activities = (data?.activities ?? []).filter((a) => a.book);

  const refresh = async () => {
    setRefreshing(true);
    await mutate();
    setRefreshing(false);
  };

  return (
    <SafeAreaView edges={["top", "left", "right"]} style={[styles.fill, { backgroundColor: colors.background }]}>
      <FlatList
        data={activities}
        keyExtractor={(a) => a.id}
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.mutedForeground} />}
        ListHeaderComponent={
          <View style={{ gap: 16, marginBottom: 16 }}>
            <AppBar />
            <Text variant="display" accessibilityRole="header">Feed</Text>
            {/* While you follow only a few people (BOO-81). */}
            <PeopleYouMayKnow variant="feed" />
            {activities.length > 0 && <Text variant="section" accessibilityRole="header" style={{ marginTop: 8 }}>Activity</Text>}
            {isLoading && <ActivityIndicator color={colors.mutedForeground} />}
            {error && (
              <View style={{ gap: 8 }}>
                <Notice tone="error" message="We couldn't load your feed. Check your connection." />
                <Button title="Try again" variant="outline" onPress={() => mutate()} />
              </View>
            )}
          </View>
        }
        ListEmptyComponent={
          data ? (
            <View style={{ gap: 10 }}>
              <Text variant="lead">Nothing here yet</Text>
              <Text variant="muted">Follow readers to see what they{"’"}re reading, finishing and loving.</Text>
              <Button title="Find readers" variant="inverse" onPress={() => router.push("/search")} />
            </View>
          ) : undefined
        }
        ItemSeparatorComponent={() => <View style={[styles.separator, { backgroundColor: colors.border }]} />}
        renderItem={({ item }) => {
          const book = item.book!;
          return (
            <View style={styles.item}>
              <Pressable accessibilityRole="link" accessibilityLabel={`${readerName(item.user)}'s profile`} onPress={() => router.push(`/u/${item.user.username}`)}>
                <Avatar image={item.user.image} name={item.user.username} colour={item.user.favColour} size={40} />
              </Pressable>
              <View style={{ flex: 1, gap: 6 }}>
                <Text>
                  <Text style={{ fontFamily: fonts.sansSemibold }} onPress={() => router.push(`/u/${item.user.username}`)}>{readerName(item.user)}</Text>{item.user.staffBadge ? <StaffSeal kind={item.user.staffBadge} size={16} pressable={false} style={styles.seal} /> : null}{item.user.displayName ? <Text variant="small"> @{item.user.username}</Text> : null}{" "}
                  {ACTIVITY_COPY[item.type](book.title)}
                </Text>
                <Text variant="small">by {book.author} · {timeAgo(item.createdAt)}</Text>
                {item.type === "RATED_BOOK" && book.rating ? <StarRating value={book.rating} size={14} /> : null}
                {item.type === "REVIEWED_BOOK" && book.review ? <ReviewText review={book.review} spoiler={book.reviewSpoiler} maxChars={220} /> : null}
                {item.type === "REVIEWED_BOOK" && book.review && book.id ? <ReportReview bookId={book.id} /> : null}
              </View>
              <Pressable accessibilityRole="link" accessibilityLabel={`${book.title} by ${book.author}`} disabled={!hasBookPage(book)} onPress={() => openBookPage(book)} hitSlop={8}>
                <BookCover book={book} width={44} />
              </Pressable>
            </View>
          );
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  // Inline in a line of text, so lifted a touch to sit on its middle.
  seal: { marginLeft: 4, transform: [{ translateY: 2 }] },
  fill: { flex: 1 },
  content: { width: "100%", maxWidth: 720, alignSelf: "center", paddingHorizontal: 16, paddingTop: 24, paddingBottom: 40 },
  item: { flexDirection: "row", gap: 12, paddingVertical: 14, alignItems: "flex-start" },
  separator: { height: StyleSheet.hairlineWidth },
});
