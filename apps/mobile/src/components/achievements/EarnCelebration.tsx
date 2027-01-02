import { useEffect, useMemo, useRef, useState } from "react";
import { AccessibilityInfo, Animated, Easing, Modal, Pressable, StyleSheet, View, useWindowDimensions } from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Defs, LinearGradient, RadialGradient, Rect, Stop } from "react-native-svg";
import { readableInk } from "@bookmark/shared/colour";
import { finishLine } from "@bookmark/shared/earnMoment";
import { medalSharePath, medalSlug } from "@bookmark/shared/medalShare";
import { READER_TIERS } from "@bookmark/shared/readerTier";
import { Share2 } from "lucide-react-native";
import { ShareImageSheet } from "@/components/share/ShareImageSheet";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { useAuth } from "@/lib/auth";
import { webUrl } from "@/lib/config";
import { useEarnMoment } from "@/lib/earnMoment";
import { OnLayer, useTheme } from "@/lib/theme";
import { MEDAL_INK, Medal, getMedalColour } from "./Medal";

// The moment a save earns something (the web's EarnCelebration): the medal or a tier-up, with confetti,
// and where a finished book leaves the reader. A finish without a medal gets a short banner instead.
export function EarnCelebration() {
  return (
    <>
      <MedalMoment />
      <FinishBanner />
    </>
  );
}

function MedalMoment() {
  const { colors, on, shadows } = useTheme();
  const { moment, clear } = useEarnMoment();
  const username = useAuth((s) => s.user?.username ?? null);
  const [sharing, setSharing] = useState(false);
  if (!moment || moment.medals.length === 0) return null;

  // A tier-up leads with the Books read rung it landed on; otherwise the first medal leads.
  const lead = (moment.tier && moment.medals.find((m) => m.achievementKey === "BOOKS_READ")) || moment.medals[0];
  const others = moment.medals.filter((m) => m !== lead);
  const tier = moment.tier ? READER_TIERS.find((t) => t.key === moment.tier!.key) : null;
  const line = finishLine(moment);
  const heading = tier ? "New reader tier" : others.length > 0 ? `${moment.medals.length} medals earned` : "Medal earned";
  const ink = tier ? readableInk(tier.colour) : MEDAL_INK;

  // The lead medal's card as an image, and its page, whose link unfurls to the same card.
  const medalUrl = username ? webUrl(medalSharePath(username, lead.key)) : null;
  const openProfile = () => {
    if (!username) return;
    clear();
    router.push(`/u/${encodeURIComponent(username)}` as never);
  };

  return (
    <Modal transparent animationType="fade" visible onRequestClose={clear}>
      <View style={styles.backdrop}>
        <Pressable accessibilityLabel="Close" style={StyleSheet.absoluteFill} onPress={clear} />
        <View style={[styles.card, { backgroundColor: on.float.float, boxShadow: shadows.float }]} accessibilityViewIsModal>
          <OnLayer value="float">
            {/* A band of the medal's colour (or the new tier's metal), with the medal over its lower edge. */}
            <View style={[styles.band, { backgroundColor: tier ? tier.colour : getMedalColour(lead.achievementKey) }]}>
              <Svg style={StyleSheet.absoluteFill} preserveAspectRatio="none" viewBox="0 0 10 10">
                <Defs>
                  {tier && (
                    <LinearGradient id="tier-up" x1="0" y1="0" x2="1" y2="1">
                      <Stop offset="0" stopColor={tier.light} />
                      <Stop offset="0.45" stopColor={tier.colour} />
                      <Stop offset="1" stopColor={tier.shade} />
                    </LinearGradient>
                  )}
                  <RadialGradient id="band-light" cx="5" cy="0" rx="6" ry="9" gradientUnits="userSpaceOnUse">
                    <Stop offset="0" stopColor="#ffffff" stopOpacity={0.22} />
                    <Stop offset="0.6" stopColor="#ffffff" stopOpacity={0} />
                  </RadialGradient>
                </Defs>
                {tier && <Rect width="10" height="10" fill="url(#tier-up)" />}
                <Rect width="10" height="10" fill="url(#band-light)" />
              </Svg>
              <Text variant="small" style={{ color: ink, letterSpacing: 1.5, fontWeight: "600" }}>{heading.toUpperCase()}</Text>
            </View>
            <View style={[styles.medalRing, { backgroundColor: on.float.float }]}>
              <Medal achievementKey={lead.achievementKey} earned size={96} />
            </View>
            <View style={styles.content}>
              <Text variant="display" style={{ textAlign: "center" }}>{tier ? `${tier.label} reader` : lead.title}</Text>
              <Text variant="muted" style={{ textAlign: "center" }}>
                {tier ? `Your avatar now wears a ${tier.label} frame, and you earned ${lead.title}.` : `${lead.achievementTitle}: ${lead.description.charAt(0).toLowerCase()}${lead.description.slice(1)}.`}
              </Text>
              {others.length > 0 && (
                <View style={styles.others}>
                  {others.map((m) => (
                    <View key={m.key} style={[styles.otherPill, { borderColor: on.float.border }]}>
                      <Medal achievementKey={m.achievementKey} earned size={24} />
                      <Text variant="small" style={{ color: colors.foreground }}>{m.title}</Text>
                    </View>
                  ))}
                </View>
              )}
              {line && (
                <View style={[styles.line, { backgroundColor: on.float.muted }]}>
                  <Text variant="small" style={{ color: colors.foreground, textAlign: "center" }}>{line}</Text>
                </View>
              )}
              {username && (
                <Text variant="small" style={{ textAlign: "center" }}>
                  {others.length > 0 ? "They now show" : "It now shows"} on{" "}
                  <Text variant="small" accessibilityRole="link" onPress={openProfile} style={{ color: colors.foreground, fontWeight: "600", textDecorationLine: "underline" }}>your profile</Text>.
                </Text>
              )}
              <View style={{ alignSelf: "stretch", gap: 8, marginTop: 4 }}>
                <Button title="Lovely" onPress={clear} />
                {medalUrl && <Button title="Save or share" variant="outline" icon={<Share2 size={16} color={colors.foreground} />} onPress={() => setSharing(true)} />}
                <Button title="See all medals" variant="outline" onPress={() => { clear(); router.push("/achievements" as never); }} />
              </View>
            </View>
          </OnLayer>
        </View>
        <Confetti colours={Array.from(new Set(moment.medals.map((m) => getMedalColour(m.achievementKey))))} />
      </View>
      {sharing && medalUrl && (
        <ShareImageSheet
          onClose={() => setSharing(false)}
          image={{
            title: lead.title,
            imagePath: `/api/achievements/image?medal=${medalSlug(lead.key)}`,
            fileName: `bookmark-medal-${medalSlug(lead.key)}`,
            aspect: 1200 / 630,
            link: { label: "Share the link to this medal", url: medalUrl, message: `I just earned ${lead.title} on Bookmark ${medalUrl}` },
          }}
        />
      )}
    </Modal>
  );
}

const PIECES = 44;

// Pieces falling from above the card in the medals' colours, once. Skipped when the phone asks for
// reduced motion.
function Confetti({ colours }: { colours: string[] }) {
  const { width, height } = useWindowDimensions();
  const [reduce, setReduce] = useState<boolean | null>(null);
  useEffect(() => {
    void AccessibilityInfo.isReduceMotionEnabled().then(setReduce);
  }, []);

  const pieces = useMemo(() => Array.from({ length: PIECES }, (_, i) => ({
    x: Math.random() * width,
    drift: (Math.random() - 0.5) * 120,
    size: 6 + Math.random() * 6,
    delay: Math.random() * 350,
    duration: 1800 + Math.random() * 900,
    spin: Math.random() > 0.5 ? 1 : -1,
    colour: [...colours, MEDAL_INK][i % (colours.length + 1)],
    fall: new Animated.Value(0),
  })), [colours, width]);

  const started = useRef(false);
  useEffect(() => {
    if (reduce !== false || started.current) return;
    started.current = true;
    Animated.parallel(pieces.map((p) => Animated.timing(p.fall, { toValue: 1, duration: p.duration, delay: p.delay, easing: Easing.out(Easing.quad), useNativeDriver: true }))).start();
  }, [reduce, pieces]);

  if (reduce !== false) return null;
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {pieces.map((p, i) => (
        <Animated.View
          key={i}
          style={{
            position: "absolute",
            left: p.x,
            top: -20,
            width: p.size,
            height: p.size * 0.6,
            borderRadius: 1,
            backgroundColor: p.colour,
            opacity: p.fall.interpolate({ inputRange: [0, 0.8, 1], outputRange: [1, 1, 0] }),
            transform: [
              { translateY: p.fall.interpolate({ inputRange: [0, 1], outputRange: [0, height * 0.9] }) },
              { translateX: p.fall.interpolate({ inputRange: [0, 1], outputRange: [0, p.drift] }) },
              { rotate: p.fall.interpolate({ inputRange: [0, 1], outputRange: ["0deg", `${p.spin * 540}deg`] }) },
            ],
          }}
        />
      ))}
    </View>
  );
}

// "Finished · 18 of 52 books in 2026 · 6 more books to Book Devourer", for a few seconds.
function FinishBanner() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { note, noteTitle = "Finished", clearNote } = useEarnMoment();
  useEffect(() => {
    if (!note) return;
    const timer = setTimeout(clearNote, 5000);
    return () => clearTimeout(timer);
  }, [note, clearNote]);
  if (!note) return null;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${noteTitle}. ${note}. Dismiss`}
      onPress={clearNote}
      style={[styles.banner, { bottom: insets.bottom + 16, backgroundColor: colors.foreground }]}
    >
      <Text style={{ color: colors.background, fontWeight: "600" }}>{noteTitle}</Text>
      <Text style={{ color: colors.background, opacity: 0.85, fontSize: 14 }}>{note}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.6)", alignItems: "center", justifyContent: "center", padding: 24 },
  card: { width: "100%", maxWidth: 380, borderRadius: 24, overflow: "hidden", alignItems: "center" },
  band: { alignSelf: "stretch", height: 112, alignItems: "center", paddingTop: 24, overflow: "hidden" },
  medalRing: { marginTop: -54, padding: 8, borderRadius: 999 },
  content: { alignSelf: "stretch", alignItems: "center", gap: 12, paddingHorizontal: 24, paddingTop: 8, paddingBottom: 24 },
  others: { flexDirection: "row", flexWrap: "wrap", justifyContent: "center", gap: 8 },
  otherPill: { flexDirection: "row", alignItems: "center", gap: 8, borderWidth: 1, borderRadius: 999, paddingVertical: 4, paddingLeft: 4, paddingRight: 12 },
  line: { borderRadius: 12, paddingHorizontal: 12, paddingVertical: 8 },
  banner: { position: "absolute", left: 16, right: 16, borderRadius: 14, paddingHorizontal: 16, paddingVertical: 12, gap: 4 },
});
