import { useState, type ReactNode } from "react";
import { ActivityIndicator, Pressable, StyleSheet, View } from "react-native";
import useSWR from "swr";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";
import { Check, Lock } from "lucide-react-native";
import { achievementCounts, achievementCountsLine } from "@bookmark/shared/achievementCounts";
import { closestMilestones, countsUp, toNextText } from "@bookmark/shared/achievements-catalog";
import { READER_TIERS, tierProgress, type ReaderTier } from "@bookmark/shared/readerTier";
import { Medal, MedalRing, MEDAL_INK, getMedalColour, tierPill } from "@/components/achievements/Medal";
import type { ProfileUser } from "@/components/profile/ProfileHeader";
import { Notice } from "@/components/ui/Notice";
import { Screen, useColumn } from "@/components/ui/Screen";
import { Divider } from "@/components/ui/Section";
import { Sheet } from "@/components/ui/Sheet";
import { Text } from "@/components/ui/Text";
import { useTheme } from "@/lib/theme";

// Achievements (the web's /achievements): the reading tier, the three rungs the reader is closest to,
// then every medal. Select one to see its milestones.

type Milestone = { value: number; title: string; description: string; earned: boolean; earnedAt: string | null };
export type Achievement = { key: string; title: string; category: string; current: number; milestones: Milestone[] };

const compact = new Intl.NumberFormat("en-GB", { notation: "compact", maximumFractionDigits: 1 });
const full = new Intl.NumberFormat("en-GB");
// "100K" fits on a medal pill; "100,000" doesn't.
const formatPill = (n: number) => (n >= 10000 ? compact.format(n) : full.format(n));
const formatNumber = (n: number) => full.format(n);
const sameYear = (d: Date) => d.getFullYear() === new Date().getFullYear();
const formatEarned = (iso: string) => { const d = new Date(iso); return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", ...(sameYear(d) ? {} : { year: "numeric" }) }); };

function summarise(a: Achievement) {
  const earned = a.milestones.filter((m) => m.earned);
  const highest = earned[earned.length - 1] ?? null;
  const next = a.milestones.find((m) => !m.earned) ?? null;
  const percent = next ? Math.max(0, Math.min(100, Math.round((a.current / next.value) * 100))) : 100;
  return { earned, highest, next, percent, total: a.milestones.length };
}

// One line on where a ladder stands: the rung reached and what the next takes, or how to start it.
// readOnly (someone else's medals) leaves out what's next: their real numbers aren't shared.
function standing(a: Achievement, readOnly = false): string {
  const { highest, next, earned, total } = summarise(a);
  if (!next) return `${highest!.title} · every milestone earned`;
  if (readOnly) return highest ? `${highest.title} · ${earned.length} of ${total} milestones` : "Not started yet";
  if (!highest) return `${toNextText(a.key, a.current, next.value)} to earn ${next.title}`;
  return countsUp(a.key) ? `${highest.title} · ${next.title} in ${toNextText(a.key, a.current, next.value)}` : `${highest.title} · next, ${next.title}`;
}

export default function Achievements() {
  const { colors } = useTheme();
  const { data, error, isLoading } = useSWR<Achievement[]>("/api/achievements");
  const [selectedKey, setSelectedKey] = useState<string | null>(null);

  if (isLoading) return <Screen><ActivityIndicator color={colors.mutedForeground} /></Screen>;
  if (error || !Array.isArray(data)) return <Screen><Notice tone="error" message="We couldn't load your achievements. Try again in a moment." /></Screen>;

  const selected = data.find((a) => a.key === selectedKey) ?? null;
  const close = () => setSelectedKey(null);

  return (
    <Screen edges={["left", "right"]}>
      <Text variant="display">Achievements</Text>
      <ReaderTierCard achievements={data} />
      <UpNext achievements={data} onSelect={setSelectedKey} />
      <MedalList achievements={data} onSelect={setSelectedKey} />
      {selected && <AchievementDetail achievement={selected} onClose={close} />}
    </Screen>
  );
}

function ProgressBar({ percent, colour }: { percent: number; colour: string }) {
  const { colors, shadows } = useTheme();
  return (
    <View style={{ flex: 1, height: 8, borderRadius: 4, backgroundColor: colors.well, boxShadow: shadows.well, overflow: "hidden" }}>
      <View style={{ width: `${percent}%`, height: 8, borderRadius: 4, backgroundColor: colour }} />
    </View>
  );
}

// The three rungs the reader is closest to, each with what's left in plain words.
function UpNext({ achievements, onSelect }: { achievements: Achievement[]; onSelect: (key: string) => void }) {
  const { colors } = useTheme();
  const closest = closestMilestones(achievements);
  if (closest.length === 0) return null;
  return (
    <View style={{ gap: 24, marginTop: 32 }}>
      <Text variant="section" accessibilityRole="header">Up next</Text>
      {closest.map(({ ladder, next, progress }) => (
        <Pressable
          key={ladder.key}
          accessibilityRole="button"
          accessibilityLabel={`${next.title}, ${ladder.title}: ${toNextText(ladder.key, ladder.current, next.value)}. View milestones`}
          onPress={() => onSelect(ladder.key)}
          style={({ pressed }) => [styles.row, pressed && styles.pressed]}
        >
          <View accessibilityRole="progressbar" accessibilityLabel={`Progress to ${next.title}`} accessibilityValue={{ min: 0, max: 100, now: Math.round(progress * 100) }}>
            <MedalRing achievementKey={ladder.key} earned={ladder.milestones.some((m) => m.earned)} percent={progress * 100} size={72} />
          </View>
          <View style={{ flex: 1 }}>
            <Text strong>{next.title}</Text>
            <Text variant="muted" style={{ color: colors.foreground }}>{toNextText(ladder.key, ladder.current, next.value)}</Text>
            <Text variant="small" style={{ marginTop: 4 }}>{ladder.title}</Text>
          </View>
        </Pressable>
      ))}
    </View>
  );
}

const CATEGORIES = [
  { key: "reading", title: "Reading" },
  { key: "consistency", title: "Consistency" },
  { key: "engagement", title: "Engagement" },
];

const COLUMNS = 3;
const COLUMN_GAP = 16;

// Every achievement in a grid, grouped by category with a hairline over each: the ring medal, the rung reached and how
// many of the ladder's rungs are earned. `heading` and `readOnly` are for another reader's medals
// (u/[username]/achievements): their progress towards the next rung isn't shared, so the ring stays empty.
export function MedalList({ achievements, onSelect, heading = "Your medals", readOnly = false }: { achievements: Achievement[]; onSelect: (key: string) => void; heading?: string; readOnly?: boolean }) {
  const { colors } = useTheme();
  const column = useColumn(COLUMNS, COLUMN_GAP);
  const earnedCount = achievements.reduce((n, a) => n + a.milestones.filter((m) => m.earned).length, 0);
  return (
    <View style={{ gap: 16, marginTop: 32 }}>
      <View style={styles.headingRow}>
        <Text variant="section" accessibilityRole="header">{heading}</Text>
        <Text variant="muted">{earnedCount} earned</Text>
      </View>
      {CATEGORIES.map((category) => {
        const ladders = achievements.filter((a) => a.category === category.key);
        if (ladders.length === 0) return null;
        return (
          <View key={category.key} style={styles.category}>
            <Divider style={styles.over} />
            <Text variant="lead" accessibilityRole="header">{category.title}</Text>
            <View style={styles.grid}>
              {ladders.map((a) => {
                const { earned, highest, percent, total } = summarise(a);
                return (
                  <Pressable
                    key={a.key}
                    accessibilityRole="button"
                    accessibilityLabel={`${a.title}: ${earned.length} of ${total} milestones earned. ${standing(a, readOnly)}. View milestones`}
                    onPress={() => onSelect(a.key)}
                    style={({ pressed }) => [{ width: column }, pressed && styles.pressed]}
                  >
                    <MedalRing achievementKey={a.key} earned={earned.length > 0} percent={readOnly ? 0 : percent} size={Math.min(88, column)} />
                    <Text variant="label" style={[{ marginTop: 12 }, !highest && { color: colors.mutedForeground }]}>{highest ? highest.title : "Not started"}</Text>
                    <Text variant="small" style={{ marginTop: 4 }}>{a.title}</Text>
                    <Text variant="small" style={{ marginTop: 4, fontVariant: ["tabular-nums"] }}>{earned.length}/{total}</Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        );
      })}
    </View>
  );
}

// readOnly: someone else's medals, earned rungs only, without progress towards the next.
export function AchievementDetail({ achievement: a, onClose, readOnly = false }: { achievement: Achievement; onClose: () => void; readOnly?: boolean }) {
  const { colors, on, fonts } = useTheme();
  const { earned, highest, next, percent, total } = summarise(a);
  const colour = getMedalColour(a.key);
  const towardsNext = next ? Math.min(a.current, next.value) : 0;
  const pill = tierPill(earned.length, total);

  return (
    <Sheet title={a.title} onClose={onClose}>
      <View style={styles.detailTop}>
        <View>
          <Medal achievementKey={a.key} earned={earned.length > 0} size={80} />
          <View style={[styles.pill, { backgroundColor: pill.backgroundColor, borderColor: pill.borderColor ?? "transparent" }]}>
            <Text variant="small" style={{ color: pill.color, fontFamily: fonts.sansSemibold }}>{formatPill(highest?.value ?? a.milestones[0].value)}</Text>
          </View>
        </View>
        <View style={{ flex: 1, gap: 4 }}>
          <Text variant="section">{highest ? highest.title : "Not started yet"}</Text>
          <Text variant="muted">{earned.length} of {total} milestones earned</Text>
          {next ? !readOnly && (
            <View style={{ marginTop: 12, gap: 8 }}>
              <View style={styles.headingRow}>
                <Text variant="small" numberOfLines={1} style={{ flex: 1 }}>Next: {next.title}</Text>
                <Text variant="small">{formatNumber(towardsNext)} / {formatNumber(next.value)}</Text>
              </View>
              <View accessibilityRole="progressbar" accessibilityLabel={`Progress to ${next.title}`} accessibilityValue={{ min: 0, max: next.value, now: towardsNext }} style={{ flexDirection: "row" }}>
                <ProgressBar percent={percent} colour={colors.foreground} />
              </View>
            </View>
          ) : (
            <Text variant="label" style={{ marginTop: 8 }}>Every milestone earned.{readOnly ? "" : " Wonderful."}</Text>
          )}
        </View>
      </View>

      <View style={{ marginTop: 24 }}>
        {a.milestones.map((m, i) => {
          const isNext = next?.value === m.value;
          const isLast = i === a.milestones.length - 1;
          return (
            <View key={m.value} style={styles.rung} accessible accessibilityLabel={`${m.title}. ${m.description}. ${m.earned ? "Earned" : isNext ? "In progress" : "Locked"}`}>
              {/* The rail between rungs fills in with the medal colour as they're earned. */}
              {!isLast && <View style={[styles.rail, { backgroundColor: m.earned ? colour : on.float.border }]} />}
              <View
                style={[
                  styles.dot,
                  m.earned ? { backgroundColor: colour } : { borderWidth: 2, borderColor: isNext ? colors.foreground : on.float.border, backgroundColor: on.float.float },
                ]}
              >
                {m.earned ? <Check size={16} strokeWidth={3} color={MEDAL_INK} />
                  : isNext ? <Text variant="small" style={{ color: colors.foreground, fontFamily: fonts.sansSemibold }}>{formatPill(m.value)}</Text>
                  : <Lock size={13} color={on.float.mutedForeground} />}
              </View>
              <View style={{ flex: 1, paddingTop: 4, opacity: !m.earned && !isNext ? 0.6 : 1 }}>
                <View style={styles.headingRow}>
                  <Text variant="label" style={{ flex: 1 }}>{m.title}</Text>
                  <Text variant="small">
                    {m.earned ? (m.earnedAt ? `Earned ${formatEarned(m.earnedAt)}` : "Earned") : isNext && !readOnly ? `${formatNumber(towardsNext)} / ${formatNumber(m.value)}` : ""}
                  </Text>
                </View>
                <Text variant="muted">{m.description}</Text>
              </View>
            </View>
          );
        })}
      </View>
    </Sheet>
  );
}

// Where the reader sits on the tier ladder, and what the next rung takes. Before Bronze there's no metal
// to show, so the swatch is the next tier's outline with the books still to go. Under the ladder, one quiet
// line of medal counts. Pass `reader` to show someone else's (their achievements screen); otherwise it's the
// signed-in reader's.
export function ReaderTierCard({ achievements, reader }: { achievements: Achievement[]; reader?: { booksRead: number } }) {
  const { colors, fonts, scheme } = useTheme();
  // A metal's own colour is too pale to read on a light page, so light mode takes its dark end.
  const ink = (t: ReaderTier) => scheme === "light" ? t.shade : t.colour;
  const { data: user } = useSWR<ProfileUser>(reader ? null : "/api/user");
  if (!reader && !user) return null;
  const booksRead = reader ? reader.booksRead : user?._count?.books ?? 0;
  const { tier, next, remaining } = tierProgress(booksRead);
  const heading = tier ? `${tier.label} reader` : `On ${reader ? "their" : "your"} way to ${next!.label}`;
  const detail = !tier
    ? `${formatNumber(booksRead)} of ${formatNumber(next!.minBooks)} books read.${reader ? "" : " Your tier frames your avatar wherever your name appears."}`
    : next ? `${formatNumber(booksRead)} books read · ${formatNumber(remaining)} more to ${next.label}` : `${formatNumber(booksRead)} books read · you've reached the top tier`;

  return (
    <View style={styles.tier}>
      <View style={styles.row}>
        {tier ? <Metal tier={tier} size={64} radius={16} /> : (
          <View style={[styles.toGo, { borderColor: ink(next!) }]}>
            <Text variant="lead" style={{ color: ink(next!) }}>{formatNumber(remaining)}</Text>
            <Text variant="small" style={{ color: ink(next!) }}>to go</Text>
          </View>
        )}
        <View style={{ flex: 1 }}>
          <Text variant="section">{heading}</Text>
          <Text variant="muted">{detail}</Text>
        </View>
      </View>

      {/* One segment per tier, each filling from the tier before it. */}
      <View style={styles.tiers}>
        {READER_TIERS.map((t, i) => {
          const from = i === 0 ? 0 : READER_TIERS[i - 1].minBooks;
          const fill = Math.max(0, Math.min(1, (booksRead - from) / (t.minBooks - from)));
          const reached = booksRead >= t.minBooks;
          return (
            <View key={t.key} style={{ flex: 1, gap: 4 }} accessible accessibilityLabel={`${t.label}, ${t.minBooks} books, ${reached ? "reached" : "not reached yet"}`}>
              <View style={{ height: 8, borderRadius: 4, backgroundColor: colors.border, overflow: "hidden" }}>
                {fill > 0 && <View style={{ width: `${fill * 100}%`, height: 8, borderRadius: 4, backgroundColor: ink(t) }} />}
              </View>
              <Text variant="small" style={{ fontFamily: fonts.sansSemibold, color: reached ? colors.foreground : colors.mutedForeground }}>{t.label}</Text>
              <Text variant="small">{formatNumber(t.minBooks)}</Text>
            </View>
          );
        })}
      </View>

      <Text variant="muted">{achievementCountsLine(achievementCounts(achievements))}</Text>
    </View>
  );
}

// A tier's metal: highlight, body and shadow, as the web's gradient.
function Metal({ tier, size, radius, children }: { tier: ReaderTier; size: number; radius: number; children?: ReactNode }) {
  return (
    <View style={{ width: size, height: size, borderRadius: radius, overflow: "hidden", alignItems: "center", justifyContent: "center" }}>
      <Svg viewBox="0 0 10 10" style={StyleSheet.absoluteFill} preserveAspectRatio="none">
        <Defs>
          <LinearGradient id={`metal-${tier.key}`} x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={tier.light} />
            <Stop offset="0.45" stopColor={tier.colour} />
            <Stop offset="1" stopColor={tier.shade} />
          </LinearGradient>
        </Defs>
        <Rect width="10" height="10" fill={`url(#metal-${tier.key})`} />
      </Svg>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  headingRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "baseline", gap: 12 },
  row: { flexDirection: "row", alignItems: "center", gap: 16 },
  pressed: { opacity: 0.8 },
  category: { gap: 16, paddingBottom: 16 },
  over: { marginBottom: 8 },
  grid: { flexDirection: "row", flexWrap: "wrap", columnGap: COLUMN_GAP, rowGap: 24 },
  pill: { position: "absolute", bottom: -10, alignSelf: "center", borderRadius: 999, borderWidth: 1, paddingHorizontal: 8 },
  detailTop: { flexDirection: "row", alignItems: "center", gap: 16 },
  rung: { flexDirection: "row", gap: 16, paddingBottom: 16 },
  rail: { position: "absolute", left: 15, top: 32, bottom: 0, width: 2 },
  dot: { width: 32, height: 32, borderRadius: 16, alignItems: "center", justifyContent: "center", zIndex: 1 },
  tier: { gap: 24, marginTop: 8 },
  tiers: { flexDirection: "row", gap: 8 },
  toGo: { width: 64, height: 64, borderRadius: 16, borderWidth: 2, borderStyle: "dashed", alignItems: "center", justifyContent: "center" },
});
