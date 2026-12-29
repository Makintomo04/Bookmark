import { Pressable, StyleSheet, View } from "react-native";
import { router } from "expo-router";
import { readerName } from "@bookmark/shared/profile";
import { StarRating } from "@/components/books/StarRating";
import { Avatar } from "@/components/profile/Avatar";
import { StaffSeal } from "@/components/profile/StaffSeal";
import { ReportReview } from "@/components/social/ReportReview";
import { ReviewText } from "@/components/social/ReviewText";
import { Text } from "@/components/ui/Text";
import type { BookReview, BookReviews, RatingSummary } from "@/lib/bookPage";
import { ratingsText } from "@/lib/bookPageCopy";
import { timeAgo } from "@/lib/social";
import { useTheme } from "@/lib/theme";
import { Block } from "./Block";

const SHOWN = 3;

// The rating and the first few reviews: the reader's own, then people they follow, then everyone else.
export function Reviews({ rating, data, onSeeAll }: { rating: RatingSummary | null; data: BookReviews | undefined; onSeeAll: () => void }) {
  if (!rating && !data) return null;
  const reviews = data?.reviews.slice(0, SHOWN) ?? [];
  return (
    <Block title="Reviews" total={data?.total || undefined} onSeeAll={reviews.length > 0 ? onSeeAll : undefined} gap={18}>
      {rating && <RatingBars rating={rating} />}
      {reviews.map((review) => <ReviewRow key={review.id} review={review} />)}
      {data && reviews.length === 0 && <Text variant="muted">No reviews yet. Finish it and yours could be the first.</Text>}
    </Block>
  );
}

function RatingBars({ rating }: { rating: RatingSummary }) {
  const { colors, fonts } = useTheme();
  return (
    <View style={styles.summary} accessible accessibilityLabel={`Rated ${rating.average} out of 5, ${ratingsText(rating.count)}. ${rating.stars.map((n, i) => `${i + 1} star: ${n}`).reverse().join(", ")}`}>
      <View style={{ gap: 4 }}>
        <Text style={{ fontFamily: fonts.display, fontSize: 44, lineHeight: 50 }}>{rating.average.toFixed(1)}</Text>
        <StarRating value={rating.average} size={14} />
        <Text variant="small">{ratingsText(rating.count)}</Text>
      </View>
      <View style={{ flex: 1, gap: 4 }}>
        {[5, 4, 3, 2, 1].map((star) => (
          <View key={star} style={styles.bar}>
            <Text variant="small" style={{ width: 8 }}>{star}</Text>
            <View style={[styles.track, { backgroundColor: colors.muted }]}>
              <View style={{ height: 6, borderRadius: 3, width: `${(rating.stars[star - 1] / rating.count) * 100}%`, backgroundColor: colors.brand }} />
            </View>
          </View>
        ))}
      </View>
    </View>
  );
}

// `report` puts Report under a review: on the See all screen, not in the page's first few.
export function ReviewRow({ review, report = false }: { review: BookReview; report?: boolean }) {
  const { fonts } = useTheme();
  const { person } = review;
  const open = () => person.username && router.push(`/u/${encodeURIComponent(person.username)}`);
  return (
    <View style={styles.review}>
      <Pressable accessibilityElementsHidden importantForAccessibility="no" onPress={open}>
        <Avatar image={person.image} name={person.username} colour={person.favColour} size={36} />
      </Pressable>
      <View style={{ flex: 1, gap: 6 }}>
        <Text accessibilityRole="link" accessibilityHint="Opens their profile" onPress={open} variant="small">
          <Text style={{ fontFamily: fonts.sansSemibold, fontSize: 15 }}>{review.isMine ? "You" : readerName(person) || "A reader"}</Text>
          {review.staffBadge ? <StaffSeal kind={review.staffBadge} size={16} pressable={false} style={styles.seal} /> : null} {timeAgo(review.at)}{review.reviewHidden ? " · only you can see this" : ""}
        </Text>
        {review.rating ? <StarRating value={review.rating} size={14} /> : null}
        <ReviewText review={review.review} spoiler={review.reviewSpoiler && !review.isMine} maxChars={report ? 1000 : 280} />
        {report && !review.isMine ? <ReportReview bookId={review.id} /> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  summary: { flexDirection: "row", alignItems: "center", gap: 20 },
  bar: { flexDirection: "row", alignItems: "center", gap: 8 },
  track: { flex: 1, height: 6, borderRadius: 3, overflow: "hidden" },
  review: { flexDirection: "row", gap: 12 },
  // Inline in a line of text, so lifted a touch to sit on its middle.
  seal: { marginLeft: 4, transform: [{ translateY: 2 }] },
});
