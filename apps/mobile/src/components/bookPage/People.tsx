import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { router } from "expo-router";
import { ChevronRight, Lock, UsersRound } from "lucide-react-native";
import { formatPercent } from "@bookmark/shared/buddyReads";
import { friendLine, type FriendOnBook } from "@bookmark/shared/friendsOnBook";
import { DEFAULT_COLOUR, readerName } from "@bookmark/shared/profile";
import { StarRating } from "@/components/books/StarRating";
import { Avatar } from "@/components/profile/Avatar";
import { StaffSeal } from "@/components/profile/StaffSeal";
import { ReviewText } from "@/components/social/ReviewText";
import { Button } from "@/components/ui/Button";
import { cardStyle } from "@/components/ui/Section";
import { Text } from "@/components/ui/Text";
import type { BookCircle } from "@/lib/bookPage";
import { circleNames } from "@/lib/bookPageCopy";
import { useTheme } from "@/lib/theme";
import { Block } from "./Block";

const FACES = 6;
const FACE = 32;
const FRIENDS_SHOWN = 5;

// The circles this copy is in: who's reading along, each at their place on one track, and what's still locked ahead.
export function Circles({ circles, me }: { circles: BookCircle[]; me: string | undefined }) {
  if (circles.length === 0) return null;
  return (
    <Block title={circles.length === 1 ? "Your reading circle" : "Your reading circles"}>
      {circles.map((circle) => <CircleCard key={circle.id} circle={circle} me={me} />)}
    </Block>
  );
}

function CircleCard({ circle, me }: { circle: BookCircle; me: string | undefined }) {
  const { colors, radii, fonts } = useTheme();
  const others = circle.members.filter((m) => m.userId !== me);
  const you = circle.members.filter((m) => m.userId === me);
  // The reader last, so their own face is on top where two share a place.
  const faces = [...others.slice(0, FACES - 1), ...you];
  const names = circleNames(others.map((m) => readerName(m) || "a reader"));
  const next = circle.nextUnlock;
  // Their place isn't counted yet, so nothing opens however far they've read. The circle asks for the length.
  const waiting = circle.lengthNeeded ? "Say how long your copy is to open comments" : next ? `${next.count} ${next.count === 1 ? "comment unlocks" : "comments unlock"} at ${formatPercent(next.position)}` : null;
  const places = [...you, ...others].map((m) => `${m.userId === me ? "you" : readerName(m) || "a reader"} at ${formatPercent(m.progress)}`).join(", ");
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={`Reading circle: ${names}. ${places}.${waiting ? ` ${waiting}.` : ""}`}
      onPress={() => router.push(`/circles/${circle.id}`)}
      style={({ pressed }) => [styles.card, cardStyle(colors, radii.lg, pressed, colors.muted)]}
    >
      <View style={styles.names}>
        <Text numberOfLines={1} style={{ flex: 1, fontFamily: fonts.sansSemibold, fontSize: 15 }}>{circle.club ? circle.club.name : names}</Text>
        <ChevronRight size={18} color={colors.mutedForeground} />
      </View>
      <View style={styles.trackRow}>
        <View style={[styles.line, { backgroundColor: colors.muted }]} />
        {/* As wide as the line less one face, so 0% and 100% both sit inside the card. */}
        <View style={styles.places}>
          {faces.map((m) => (
            <View key={m.userId} style={[styles.face, { left: `${Math.max(0, Math.min(100, m.progress))}%` }]}>
              <Avatar image={m.image} name={m.username} colour={m.favColour} size={FACE} />
            </View>
          ))}
        </View>
      </View>
      {waiting && (
        <View style={styles.locked}>
          <Lock size={14} color={colors.mutedForeground} />
          <Text variant="muted">{waiting}</Text>
        </View>
      )}
    </Pressable>
  );
}

// Friends who have the book. Anyone already in the circle above isn't said twice.
export function Friends({ friends, inCircle, onStartCircle }: { friends: FriendOnBook[]; inCircle: Set<string>; onStartCircle?: () => void }) {
  const { colors } = useTheme();
  const [all, setAll] = useState(false);
  const rest = friends.filter((f) => !f.person.username || !inCircle.has(f.person.username));
  if (rest.length === 0 && !onStartCircle) return null;
  const shown = all ? rest : rest.slice(0, FRIENDS_SHOWN);
  return (
    <Block title={inCircle.size > 0 ? "Other friends" : "Friends"} total={rest.length || undefined} gap={16}>
      {rest.length === 0 && <Text variant="muted">None of your friends have this one yet. Start a circle and read it together.</Text>}
      {shown.map((friend, i) => <FriendRow key={friend.person.username ?? i} friend={friend} />)}
      {rest.length > shown.length && <Button title={`Show all ${rest.length}`} variant="secondary" onPress={() => setAll(true)} />}
      {onStartCircle && <Button title="Start a reading circle" variant="outline" icon={<UsersRound size={18} color={colors.foreground} />} onPress={onStartCircle} />}
    </Block>
  );
}

function FriendRow({ friend }: { friend: FriendOnBook }) {
  const { colors, fonts } = useTheme();
  const { person, percent } = friend;
  const name = readerName(person) || "A reader";
  const open = () => person.username && router.push(`/u/${encodeURIComponent(person.username)}`);
  return (
    <View style={styles.friend}>
      <Pressable accessibilityElementsHidden importantForAccessibility="no" onPress={open}>
        <Avatar image={person.image} name={person.username} colour={person.favColour} size={40} />
      </Pressable>
      <View style={styles.friendBody}>
        <Text accessibilityRole="link" accessibilityHint="Opens their profile" onPress={open} variant="muted" style={{ fontSize: 15, lineHeight: 22 }}>
          <Text style={{ fontFamily: fonts.sansSemibold, fontSize: 15 }}>{name}</Text>
          {person.staffBadge ? <StaffSeal kind={person.staffBadge} size={16} pressable={false} style={styles.seal} /> : null} {friendLine(friend)}
        </Text>
        {percent ? (
          <View style={[styles.bar, { backgroundColor: colors.muted }]}>
            <View style={{ height: 4, borderRadius: 2, width: `${percent}%`, backgroundColor: person.favColour || DEFAULT_COLOUR }} />
          </View>
        ) : null}
        {friend.rating ? <StarRating value={friend.rating} size={16} /> : null}
        {friend.review ? <ReviewText review={friend.review} spoiler={friend.reviewSpoiler} maxChars={140} /> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { padding: 16, gap: 16 },
  names: { flexDirection: "row", alignItems: "center", gap: 8 },
  trackRow: { height: FACE, justifyContent: "center" },
  line: { height: 4, borderRadius: 2 },
  places: { position: "absolute", top: 0, bottom: 0, left: 0, right: FACE },
  face: { position: "absolute", top: 0 },
  locked: { flexDirection: "row", alignItems: "center", gap: 8 },
  friend: { flexDirection: "row", gap: 12 },
  friendBody: { flex: 1, gap: 6, minHeight: 40, justifyContent: "center" },
  bar: { height: 4, borderRadius: 2, overflow: "hidden" },
  // Inline in a line of text, so lifted a touch to sit on its middle.
  seal: { marginLeft: 4, transform: [{ translateY: 2 }] },
});
