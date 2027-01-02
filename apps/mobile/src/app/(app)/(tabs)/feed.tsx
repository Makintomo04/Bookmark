import { useMemo, useState } from "react";
import { ActivityIndicator, FlatList, RefreshControl, StyleSheet, View } from "react-native";
import { router } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import useSWR from "swr";
import { layoutFeed, type FeedGroup } from "@bookmark/shared/feedLayout";
import { ActivityCard, LeadReview, ShelfChanges } from "@/components/social/FeedParts";
import { PeopleYouMayKnow } from "@/components/social/PeopleYouMayKnow";
import { AppBar } from "@/components/ui/AppBar";
import { Button } from "@/components/ui/Button";
import { Notice } from "@/components/ui/Notice";
import { Text } from "@/components/ui/Text";
import type { Activity } from "@/lib/social";
import { useTheme } from "@/lib/theme";

// What the people you follow are reading (the web's /feed): the newest review leads, then everything else under a
// heading for when it was.
export default function Feed() {
  const { colors } = useTheme();
  // The first page only; paging back is still to do here.
  const { data, error, isLoading, mutate } = useSWR<{ activities: Activity[]; hasMore: boolean }>("/api/feed");
  const { data: settings } = useSWR<{ showSpoilers: boolean }>("/api/user/privacy");
  const spoilersShown = !!settings?.showSpoilers;
  const { lead, groups } = useMemo(() => layoutFeed(data ? [data.activities] : [], { now: new Date(), spoilersShown }), [data, spoilersShown]);
  const [refreshing, setRefreshing] = useState(false);

  const refresh = async () => {
    setRefreshing(true);
    await mutate();
    setRefreshing(false);
  };

  return (
    <SafeAreaView edges={["top", "left", "right"]} style={[styles.fill, { backgroundColor: colors.background }]}>
      <FlatList
        data={groups}
        keyExtractor={(g) => g.key}
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.mutedForeground} />}
        ListHeaderComponent={
          <View style={{ gap: 48 }}>
            <View style={{ gap: 16 }}>
              <AppBar />
              <Text variant="display" accessibilityRole="header">Feed</Text>
              {lead && <LeadReview activity={lead} />}
              {isLoading && <ActivityIndicator color={colors.mutedForeground} />}
              {error && (
                <View style={{ gap: 8 }}>
                  <Notice tone="error" message="We couldn't load your feed. Check your connection." />
                  <Button title="Try again" variant="outline" onPress={() => mutate()} />
                </View>
              )}
            </View>
            {/* While you follow only a few people (BOO-81). */}
            <PeopleYouMayKnow variant="feed" />
          </View>
        }
        ListEmptyComponent={
          data && !lead ? (
            <View style={[styles.empty, { borderColor: colors.input }]}>
              <Text variant="lead">Nothing here yet</Text>
              <Text variant="muted">Follow some readers to see what they{"’"}re reading, finishing and loving.</Text>
              <View style={{ alignSelf: "flex-start", marginTop: 8 }}><Button title="Find readers" variant="inverse" onPress={() => router.push("/search")} /></View>
            </View>
          ) : undefined
        }
        renderItem={({ item }) => <Group group={item} />}
      />
    </SafeAreaView>
  );
}

function Group({ group }: { group: FeedGroup<Activity> }) {
  const entries = [...group.reviews, ...group.books];
  return (
    // The rows of a list bring their own room, so they start closer to the heading than a cover does.
    <View style={{ gap: entries.length > 0 ? 24 : 8 }}>
      {group.label && <Text variant="section" accessibilityRole="header">{group.label}</Text>}
      <View style={{ gap: 32 }}>
        {entries.map((activity) => <ActivityCard key={activity.id} activity={activity} />)}
        {group.shelf.length > 0 && <ShelfChanges items={group.shelf} />}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  content: { width: "100%", maxWidth: 560, alignSelf: "center", paddingHorizontal: 16, paddingTop: 24, paddingBottom: 40, gap: 48 },
  empty: { gap: 4, padding: 24, borderWidth: 1, borderStyle: "dashed", borderRadius: 16 },
});
