import { Pressable, StyleSheet, View } from "react-native";
import { router } from "expo-router";
import { readerName } from "@bookmark/shared/profile";
import { StarRating } from "@/components/books/StarRating";
import { Avatar } from "@/components/profile/Avatar";
import { StaffSeal } from "@/components/profile/StaffSeal";
import { ReportReview } from "@/components/social/ReportReview";
import { ReviewText } from "@/components/social/ReviewText";
import { Card } from "@/components/ui/Card";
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
    <Block title="Reviews" total={data?.total || undefined} onSeeAll={reviews.length > 0 ? onSeeAll : undefined}>
      {rating && <RatingBars rating={rating} />}
      {reviews.map((review) => <ReviewRow key={review.id} review={review} />)}
      {data && reviews.length === 0 && <Text variant="muted">No reviews yet. Finish it and yours could be the first.</Text>}
    </Block>
  );
}

function RatingBars({ rating }: { rating: RatingSummary }) {
  return (
    <Card style={styles.summary} accessible accessibilityLabel={`Rated ${rating.average} out of 5, ${ratingsText(rating.count)}. ${rating.stars.map((n, i) => `${i + 1} star: ${n}`).reverse().join(", ")}`}>
      <View style={{ gap: 4 }}>
        <Text variant="hero" style={{ fontVariant: ["tabular-nums"] }}>{rating.average.toFixed(1)}</Text>
        <StarRating value={rating.average} size={16} />
        <Text variant="small">{ratingsText(rating.count)}</Text>
      </View>
      <View style={{ flex: 1, gap: 4 }}>
        {[5, 4, 3, 2, 1].map((star) => <Bar key={star} star={star} share={(rating.stars[star - 1] / rating.count) * 100} />)}
      </View>
    </Card>
  );
}

function Bar({ star, share }: { star: number; share: number }) {
  const { on, colors, shadows } = useTheme();
  return (
    <View style={styles.bar}>
      <Text variant="small" style={{ width: 8 }}>{star}</Text>
      <View style={[styles.track, { backgroundColor: on.card.well, boxShadow: shadows.well }]}>
        <View style={{ height: 8, borderRadius: 4, width: `${share}%`, backgroundColor: colors.brand }} />
      </View>
    </View>
  );
}

// `report` puts Report in the corner of a review: on the See all screen, not in the page's first few.
export function ReviewRow({ review, report = false }: { review: BookReview; report?: boolean }) {
  const { person } = review;
  const open = () => person.username && router.push(`/u/${encodeURIComponent(person.username)}`);
  return (
    <Card style={{ gap: 12 }}>
      <View style={styles.review}>
        <Pressable accessibilityElementsHidden importantForAccessibility="no" onPress={open}>
          <Avatar image={person.image} name={person.username} colour={person.favColour} size={40} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text strong numberOfLines={1} accessibilityRole="link" accessibilityHint="Opens their profile" onPress={open}>
            {review.isMine ? "You" : readerName(person) || "A reader"}{review.staffBadge ? <StaffSeal kind={review.staffBadge} size={16} pressable={false} style={styles.seal} /> : null}
          </Text>
          <Text variant="muted">{timeAgo(review.at)}{review.reviewHidden ? " · only you can see this" : ""}</Text>
        </View>
        {report && !review.isMine ? <ReportReview bookId={review.id} menu /> : null}
      </View>
      {/* On a line of their own: beside the name they'd cut it short on a small phone. */}
      {review.rating ? <StarRating value={review.rating} size={20} /> : null}
      <ReviewText review={review.review} spoiler={review.reviewSpoiler && !review.isMine} maxChars={report ? 1000 : 280} />
    </Card>
  );
}

const styles = StyleSheet.create({
  summary: { flexDirection: "row", alignItems: "center", gap: 24 },
  bar: { flexDirection: "row", alignItems: "center", gap: 8 },
  track: { flex: 1, height: 8, borderRadius: 4, overflow: "hidden" },
  review: { flexDirection: "row", alignItems: "center", gap: 12 },
  // Inline in a line of text, so lifted a touch to sit on its middle.
  seal: { paddingLeft: 4, transform: [{ translateY: 2 }] },
});
