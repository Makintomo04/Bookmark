import { useState } from "react";
import { readerName } from "@bookmark/shared/profile";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { router } from "expo-router";
import useSWR from "swr";
import { Plus } from "lucide-react-native";
import { circleStanding, formatPercent, leadCircle, othersStanding, readingWith } from "@bookmark/shared/buddyReads";
import { BookCover } from "@/components/books/BookCover";
import { TintTile } from "@/components/books/TintTile";
import { CircleTrack } from "@/components/circles/CircleTrack";
import { AppBar } from "@/components/ui/AppBar";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Notice } from "@/components/ui/Notice";
import { Screen } from "@/components/ui/Screen";
import { SectionHeading } from "@/components/ui/Section";
import { Text } from "@/components/ui/Text";
import { ApiError, api } from "@/lib/api";
import { refreshAfterBookChange } from "@/lib/books";
import type { CircleInvite, CircleList, CircleSummary } from "@/lib/circles";
import { ClubsSection } from "@/components/clubs/ClubsSection";
import { useTheme } from "@/lib/theme";
import { StaffSeal } from "@/components/profile/StaffSeal";

// Your reading circles (the web's /circles): the one you're in the middle of leads in its book's colours, then the
// others, the invites waiting for an answer, your clubs, and what's finished.
export default function Circles() {
  const { colors } = useTheme();
  const { data, error, isLoading, mutate } = useSWR<CircleList>("/api/buddy-reads");
  const active = data?.buddyReads.filter((c) => !circleStanding(c).finished) ?? [];
  const past = data?.buddyReads.filter((c) => circleStanding(c).finished) ?? [];
  const lead = leadCircle(active);
  const blocked = !!data?.hosting && !data.hosting.allowed;

  return (
    <Screen>
      <AppBar />
      <View style={{ gap: 8 }}>
        <Text variant="display" accessibilityRole="header">Reading circles</Text>
        <Text variant="muted">Read a book with friends at your own pace. Comments stay locked until you reach them.</Text>
      </View>
      {blocked && data?.hosting?.message ? <Notice message={data.hosting.message} /> : null}
      {/* At the limit: the Plus screen when Plus lifts it, rather than a dead button (BOO-94); otherwise it stays off. */}
      <Button
        title="Start a reading circle"
        variant="inverse"
        icon={<Plus size={20} color={colors.background} />}
        disabled={blocked && !data?.hosting?.upgrade}
        onPress={() => router.push((blocked ? "/plus" : "/circles/new") as never)}
      />
      {isLoading && <ActivityIndicator color={colors.mutedForeground} />}
      {error && (
        <View style={{ gap: 8 }}>
          <Notice tone="error" message="We couldn't load your reading circles. Check your connection." />
          <Button title="Try again" variant="outline" onPress={() => mutate()} />
        </View>
      )}
      {data && data.buddyReads.length === 0 && (
        <View style={[styles.empty, { borderColor: colors.input }]}>
          <Text variant="lead">No circles yet</Text>
          <Text variant="muted">Start one with the book you{"’"}re reading and share the link.</Text>
        </View>
      )}
      {lead && (
        <View style={styles.section}>
          <SectionHeading title="Reading now" />
          <LeadCircle circle={lead} />
          {active.filter((c) => c !== lead).map((circle) => <CircleCard key={circle.id} circle={circle} />)}
        </View>
      )}
      {data && data.invites.length > 0 && (
        <View style={styles.section}>
          <SectionHeading title="Invites" />
          {data.invites.map((invite) => <InviteRow key={invite.id} invite={invite} onChange={() => mutate()} />)}
        </View>
      )}
      <View style={styles.section}><ClubsSection /></View>
      {past.length > 0 && (
        <View style={styles.section}>
          <SectionHeading title="Finished and archived" />
          {past.map((circle) => <CircleCard key={circle.id} circle={circle} finished />)}
        </View>
      )}
    </Screen>
  );
}

const coverOf = ({ title, author, coverImage, cardColour }: CircleSummary) => ({ title, author, coverImage, cardColour });

// What's said about a circle, apart from its track: who it's with, where the others are, and where you are.
function useCircleWords(circle: CircleSummary) {
  const { data: me } = useSWR<{ id: string }>("/api/user");
  const members = circle.members.map((m) => ({ ...m, isYou: m.userId === me?.id }));
  const { label, summary } = circleStanding({ ...circle, members: members.map((m) => ({ ...m, name: readerName(m) })) });
  return {
    members,
    label,
    company: `${circle.club ? `${circle.club.name}. ` : ""}${readingWith(members.filter((m) => !m.isYou).map((m) => readerName(m)))}${!circle.club && circle.isHost ? ". You're hosting" : ""}`,
    // Named, when there's someone to name.
    others: othersStanding(summary) || `${label}.`,
    you: `You're at ${formatPercent(circle.myProgress)}`,
  };
}

const open = (circle: CircleSummary) => router.push(`/circles/${circle.id}`);

function LeadCircle({ circle }: { circle: CircleSummary }) {
  const { shadows } = useTheme();
  const { members, company, others, you } = useCircleWords(circle);
  return (
    <TintTile book={circle} accessibilityLabel={`${circle.title}. ${company}. ${you}. ${others}`} onPress={() => open(circle)}>
      <View style={styles.row}>
        <View style={{ boxShadow: shadows.book }}><BookCover book={coverOf(circle)} width={96} /></View>
        <View style={{ flex: 1, gap: 4 }}>
          <Text variant="section" numberOfLines={4}>{circle.title}</Text>
          <Text variant="muted">{company}</Text>
        </View>
      </View>
      <CircleTrack members={members} progress={circle.myProgress} />
      <View style={styles.foot}>
        <Text variant="muted" style={{ flexShrink: 1 }}>{others}</Text>
        <Text variant="label">{you}</Text>
      </View>
    </TintTile>
  );
}

// One that's finished has no track: everyone's at the end of it.
function CircleCard({ circle, finished }: { circle: CircleSummary; finished?: boolean }) {
  const { shadows } = useTheme();
  const { members, company, label, you } = useCircleWords(circle);
  return (
    <Card accessibilityLabel={`${circle.title}. ${company}. ${finished ? label : `${you}. ${label}`}`} onPress={() => open(circle)} style={{ gap: 16 }}>
      <View style={styles.row}>
        <View style={{ boxShadow: shadows.book }}><BookCover book={coverOf(circle)} width={72} /></View>
        <View style={{ flex: 1, gap: 4 }}>
          <Text variant="lead" numberOfLines={2}>{circle.title}</Text>
          <Text variant="muted" numberOfLines={2}>{company}</Text>
          {finished && <Text variant="small">{label}</Text>}
        </View>
      </View>
      {!finished && (
        <>
          <CircleTrack members={members} progress={circle.myProgress} />
          <View style={styles.foot}>
            <Text variant="muted" style={{ flexShrink: 1 }}>{label}</Text>
            <Text variant="label">{you}</Text>
          </View>
        </>
      )}
    </Card>
  );
}

function InviteRow({ invite, onChange }: { invite: CircleInvite; onChange: () => void }) {
  const { colors } = useTheme();
  const [busy, setBusy] = useState<"join" | "decline" | null>(null);
  const [error, setError] = useState<string | null>(null);

  const join = async () => {
    setBusy("join");
    setError(null);
    try {
      const result = await api.post<{ buddyReadId: string }>("/api/buddy-reads/join", { code: invite.buddyRead.inviteCode });
      await refreshAfterBookChange();
      onChange();
      router.push(`/circles/${result.buddyReadId}`);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Couldn't join. Try again.");
    } finally {
      setBusy(null);
    }
  };

  const decline = async () => {
    setBusy("decline");
    await api.delete(`/api/buddy-reads/${invite.buddyRead.id}/invite`).catch(() => {});
    setBusy(null);
    onChange();
  };

  return (
    <Card style={{ gap: 16 }}>
      <View style={{ flexDirection: "row", gap: 16, alignItems: "center" }}>
        <BookCover book={{ title: invite.buddyRead.title, author: invite.buddyRead.author, coverImage: invite.buddyRead.coverImage, cardColour: invite.buddyRead.cardColour }} width={48} />
        <View style={{ flex: 1, gap: 4 }}>
          <Text strong numberOfLines={2}>{invite.buddyRead.title}</Text>
          <Text variant="muted">{readerName(invite.inviter) || "A reader"}{invite.inviter.staffBadge ? <StaffSeal kind={invite.inviter.staffBadge} size={14} pressable={false} style={styles.seal} /> : null} asked you to read along</Text>
        </View>
      </View>
      {error && <Text variant="small" style={{ color: colors.danger }}>{error}</Text>}
      <View style={{ flexDirection: "row", gap: 8 }}>
        <View style={{ flex: 1 }}><Button title="Join" variant="inverse" loading={busy === "join"} disabled={!!busy} onPress={join} /></View>
        <View style={{ flex: 1 }}><Button title="Decline" variant="outline" loading={busy === "decline"} disabled={!!busy} onPress={decline} /></View>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  // Inline in a line of text, so lifted a touch to sit on its middle.
  seal: { paddingLeft: 4, transform: [{ translateY: 2 }] },
  // On top of the screen's own 16 between things.
  section: { gap: 16, marginTop: 24 },
  row: { flexDirection: "row", gap: 16, alignItems: "center" },
  foot: { flexDirection: "row", flexWrap: "wrap", alignItems: "baseline", justifyContent: "space-between", columnGap: 16, rowGap: 4 },
  empty: { gap: 4, padding: 24, borderWidth: 1, borderStyle: "dashed", borderRadius: 16 },
});
