import { Fragment } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { router } from "expo-router";
import { readerName } from "@bookmark/shared/profile";
import { StarRating } from "@/components/books/StarRating";
import { Avatar } from "@/components/profile/Avatar";
import { StaffSeal } from "@/components/profile/StaffSeal";
import { ReportReview } from "@/components/social/ReportReview";
import { ReviewText } from "@/components/social/ReviewText";
import { Divider } from "@/components/ui/Section";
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
      {(rating || reviews.length > 0) && (
        <View>
          {rating && <RatingBars rating={rating} />}
          {reviews.map((review, i) => <Fragment key={review.id}>{(rating || i > 0) && <ReviewLine />}<ReviewRow review={review} /></Fragment>)}
        </View>
      )}
      {data && reviews.length === 0 && <Text variant="muted">No reviews yet. Finish it and yours could be the first.</Text>}
    </Block>
  );
}

function RatingBars({ rating }: { rating: RatingSummary }) {
  return (
    <View style={styles.summary} accessible accessibilityLabel={`Rated ${rating.average} out of 5, ${ratingsText(rating.count)}. ${rating.stars.map((n, i) => `${i + 1} star: ${n}`).reverse().join(", ")}`}>
      <View style={{ gap: 4 }}>
        <Text variant="hero" style={{ fontVariant: ["tabular-nums"] }}>{rating.average.toFixed(1)}</Text>
        <StarRating value={rating.average} size={16} />
        <Text variant="small">{ratingsText(rating.count)}</Text>
      </View>
      <View style={{ flex: 1, gap: 8 }}>
        {[5, 4, 3, 2, 1].map((star) => <Bar key={star} star={star} share={(rating.stars[star - 1] / rating.count) * 100} />)}
      </View>
    </View>
  );
}

function Bar({ star, share }: { star: number; share: number }) {
  const { colors } = useTheme();
  return (
    <View style={styles.bar}>
      <Text variant="small" style={{ width: 8 }}>{star}</Text>
      <View style={[styles.track, { backgroundColor: colors.border }]}>
        <View style={{ height: 8, borderRadius: 4, width: `${share}%`, backgroundColor: colors.brand }} />
      </View>
    </View>
  );
}

// Between one review and the next.
export const ReviewLine = () => <Divider style={{ marginVertical: 24 }} />;

// On the page with no box, as on the web: the stars and the date under the name, and what they said under those, in
// line with them. `report` puts Report in the corner of a review: on the See all screen, not in the page's first few.
export function ReviewRow({ review, report = false }: { review: BookReview; report?: boolean }) {
  const { person } = review;
  const open = () => person.username && router.push(`/u/${encodeURIComponent(person.username)}`);
  return (
    <View style={styles.review}>
      <Pressable accessibilityElementsHidden importantForAccessibility="no" onPress={open}>
        <Avatar image={person.image} name={person.username} colour={person.favColour} size={40} />
      </Pressable>
      <View style={{ flex: 1, gap: 12 }}>
        <View style={{ gap: 4, paddingRight: report && !review.isMine ? 32 : 0 }}>
          <Text strong numberOfLines={1} accessibilityRole="link" accessibilityHint="Opens their profile" onPress={open}>
            {review.isMine ? "You" : readerName(person) || "A reader"}{review.staffBadge ? <StaffSeal kind={review.staffBadge} size={16} pressable={false} style={styles.seal} /> : null}
          </Text>
          <View style={styles.when}>
            {review.rating ? <StarRating value={review.rating} size={16} /> : null}
            <Text variant="muted">{timeAgo(review.at)}{review.reviewHidden ? " · only you can see this" : ""}</Text>
          </View>
        </View>
        <ReviewText review={review.review} spoiler={review.reviewSpoiler && !review.isMine} maxChars={report ? 1000 : 280} />
      </View>
      {report && !review.isMine ? <View style={styles.corner}><ReportReview bookId={review.id} menu /></View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  summary: { flexDirection: "row", alignItems: "center", gap: 24 },
  bar: { flexDirection: "row", alignItems: "center", gap: 8 },
  track: { flex: 1, height: 8, borderRadius: 4, overflow: "hidden" },
  review: { flexDirection: "row", alignItems: "flex-start", gap: 16 },
  when: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", columnGap: 12 },
  // On the name's middle line.
  corner: { position: "absolute", top: -8, right: -8 },
  // Inline in a line of text, so lifted a touch to sit on its middle.
  seal: { paddingLeft: 4, transform: [{ translateY: 2 }] },
});
