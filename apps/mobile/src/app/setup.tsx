import { useEffect, useRef, useState } from "react";
import { AccessibilityInfo, ActivityIndicator, Animated, Easing, Pressable, StyleSheet, View } from "react-native";
import useSWR from "swr";
import { BookOpen, ChevronRight, Compass, Target, Upload, UsersRound } from "lucide-react-native";
import { bannerTint } from "@bookmark/shared/banners";
import { GENRES } from "@bookmark/shared/genres";
import { GOAL_BOOKS_MAX } from "@bookmark/shared/goals";
import { DEFAULT_COLOUR, DISPLAY_NAME_MAX, displayNameProblem, normaliseDisplayName, normaliseUsername, readerName, suggestUsername, usernameProblem } from "@bookmark/shared/profile";
import { PROFILE_HINT, PROFILE_OPTIONS } from "@bookmark/shared/settingsCopy";
import type { ProfileVisibility } from "@bookmark/shared/enums";
import { ColourPicker, PhotoPicker, usernameHint, useUsernameAvailability } from "@/components/profile/ProfileFields";
import { Button } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { ListGroup } from "@/components/ui/ListGroup";
import { Notice } from "@/components/ui/Notice";
import { Ribbon, ribbonReach } from "@/components/ui/Ribbon";
import { Screen } from "@/components/ui/Screen";
import { cardStyle } from "@/components/ui/Section";
import { Segmented } from "@/components/ui/Segmented";
import { Text } from "@/components/ui/Text";
import { TextField } from "@/components/ui/TextField";
import { ApiError, api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useStart } from "@/lib/start";
import { useTheme } from "@/lib/theme";

// Onboarding, after the web's /new-user: 1. username, picture and colour; 2. favourite genres and who can
// see the profile; 3. ways to start (a reading circle first, as on the landing page, then the first-book
// picker for a reader who doesn't know what to read yet), and a yearly goal.
// Someone who already has somewhere to be, a place to keep or an invite to answer (lib/start.ts), only gives a name
// and says who can see them; the rest is in Settings when they want it.
// Saving step 1 finishes onboarding on the server, but the app only moves on to the tabs when the reader
// leaves step 3 (refreshUser), so steps 2 and 3 aren't skipped.

type Step = 1 | 2 | 3;
type Me = { id: string; name: string | null; email: string | null; image: string | null };
type Settings = { favGenres: string[]; profileVisibility: ProfileVisibility };

const GOAL_PRESETS = [12, 24, 52];

export default function Setup() {
  const [step, setStep] = useState<Step>(1);
  const { data: me } = useSWR<Me>("/api/user");
  const { colors } = useTheme();
  const quick = useStart((s) => !!s.held || !!s.invite);

  return (
    <Screen page={step}>
      {quick ? <Ribbon height={RIBBON} style={{ marginBottom: 8 }} /> : <Progress step={step} />}
      {!me ? (
        <ActivityIndicator color={colors.mutedForeground} />
      ) : step === 1 ? (
        <ProfileStep me={me} quick={quick} onDone={() => setStep(2)} />
      ) : step === 2 ? (
        <CommunityStep onDone={() => setStep(3)} />
      ) : (
        <StartStep />
      )}
    </Screen>
  );
}

// The ribbon keeps the reader's place: it pulls further out of the page with each step, as on the web on a phone, and
// on the last one reaches across to the count.
const RIBBON = 28;
function Progress({ step }: { step: Step }) {
  // The width beside the count, once it's laid out.
  const [room, setRoom] = useState(0);
  const pull = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const toValue = Math.max(0, ((room - ribbonReach(RIBBON)) * (step - 1)) / 2);
    void AccessibilityInfo.isReduceMotionEnabled().then((reduce) => {
      if (reduce) return pull.setValue(toValue);
      Animated.timing(pull, { toValue, duration: 420, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
    });
  }, [step, room, pull]);
  return (
    <View style={styles.progress} accessible accessibilityLabel={`Step ${step} of 3`}>
      <View style={{ flex: 1 }} onLayout={(e) => setRoom(e.nativeEvent.layout.width)}>
        <Animated.View style={{ transform: [{ translateX: pull }] }}><Ribbon height={RIBBON} /></Animated.View>
      </View>
      <Text variant="muted" maxFontSizeMultiplier={1.5}>Step {step} of 3</Text>
    </View>
  );
}

// ---- 1. Profile -------------------------------------------------------------------------------

function ProfileStep({ me, quick, onDone }: { me: Me; quick: boolean; onDone: () => void }) {
  const { colors, radii, fonts } = useTheme();
  const refreshUser = useAuth((s) => s.refreshUser);
  // Only the quick way in asks here; otherwise it's the next step's question.
  const { data: settings } = useSWR<Settings>(quick ? "/api/user/privacy" : null);
  const [chosen, setChosen] = useState<ProfileVisibility | null>(null);
  const visibility = chosen ?? settings?.profileVisibility ?? "PUBLIC";
  const [username, setUsername] = useState(() => suggestUsername(me));
  const [displayName, setDisplayName] = useState("");
  const [colour, setColour] = useState(DEFAULT_COLOUR);
  // Google and Apple accounts may arrive with a picture; start from it.
  const [image, setImage] = useState<string | null>(me.image || null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const name = normaliseUsername(username);
  const problem = name ? usernameProblem(name) : null;
  const availability = useUsernameAvailability(username);
  const displayNameError = displayNameProblem(normaliseDisplayName(displayName));

  const save = async () => {
    if (problem) return setError(problem);
    if (availability === "taken") return setError("That username is already taken.");
    if (displayNameError) return setError(displayNameError);
    setSaving(true);
    setError(null);
    try {
      // First, so nobody who asked to be private is public for a moment.
      if (quick && chosen) await api.patch("/api/user/privacy", { profileVisibility: chosen });
      await api.post("/api/new-user", { username: name, displayName: normaliseDisplayName(displayName) || undefined, color: colour, imageSrc: image || undefined });
      if (!quick) return onDone();
      // Straight into the app, which opens what they came for.
      useStart.setState({ isNew: true });
      await refreshUser();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Couldn't save your profile. Check your connection and try again.");
      setSaving(false);
    }
  };

  return (
    <View style={styles.step}>
      <View style={styles.intro}>
        <Text variant="poster" accessibilityRole="header">{quick ? "What should we call\u00A0you?" : "Set up your profile"}</Text>
        <Text variant="muted">{quick ? "It’s how other readers see you. Change it any time." : "This is how other readers see you. You can change it any time."}</Text>
      </View>

      {/* A live preview of the top of their profile: the strip every profile has until they upload a banner
          (BOO-99), the picture over it, and the name it will go by. */}
      <View style={[cardStyle(colors, radii.lg), { overflow: "hidden" }]}>
        <View style={[styles.preview, { backgroundColor: bannerTint(colour, colors.popover) }]} />
        <View style={styles.previewBody}>
          <View style={styles.previewPhoto}><PhotoPicker compact image={image} name={name} colour={colour} onChange={setImage} /></View>
          <View style={{ gap: 2 }}>
            {image && (
              <Pressable accessibilityRole="button" onPress={() => setImage(null)} hitSlop={8} style={styles.removePhoto}>
                <Text variant="muted">Remove photo</Text>
              </Pressable>
            )}
            <Text numberOfLines={1} style={{ fontFamily: fonts.display, fontSize: 20, lineHeight: 26 }}>{normaliseDisplayName(displayName) || name || "Your name"}</Text>
            <Text variant="muted" numberOfLines={1}>@{name || "username"}</Text>
          </View>
        </View>
      </View>

      <TextField
        label="Username"
        prefix="@"
        value={username}
        onChangeText={setUsername}
        autoCapitalize="none"
        autoCorrect={false}
        error={error ?? problem}
        hint={usernameHint(name, availability)}
        hintTone={availability === "taken" ? "danger" : availability === "available" ? "good" : "muted"}
      />
      {quick ? (
        <View style={{ gap: 6 }}>
          <Segmented label="Who can see your profile" options={PROFILE_OPTIONS} value={visibility} onChange={setChosen} disabled={saving} />
          <Text variant="small">{PROFILE_HINT[visibility]}</Text>
        </View>
      ) : (
      <>
      <TextField
        label="Display name"
        labelNote="optional"
        placeholder="How should readers know you?"
        value={displayName}
        onChangeText={(t) => setDisplayName(t.slice(0, DISPLAY_NAME_MAX))}
        autoCapitalize="words"
        error={displayNameError}
        hint="Heads your profile, with your username under it. Leave it blank to go by your username."
      />

      <ColourPicker value={colour} onChange={setColour} />
      </>
      )}

      <View style={styles.foot}>
        <Button title={saving ? "Saving…" : "Continue"} size="lg" loading={saving} disabled={availability === "checking"} onPress={save} />
        <SignedInAs email={me.email} />
      </View>
    </View>
  );
}

// An emailed link makes an account for whatever address it was sent to, so a reader who mistyped theirs ends up
// here. This shows which one they're using, and lets them leave before it has a username.
function SignedInAs({ email }: { email: string | null }) {
  const signOut = useAuth((s) => s.signOut);
  const [leaving, setLeaving] = useState(false);
  return (
    <View style={styles.signedInAs}>
      <Text variant="muted" style={{ flexShrink: 1 }}>{email ? `Signed in as ${email}` : "Not your account?"}</Text>
      <Button title="Sign out" variant="ghost" loading={leaving} onPress={() => { setLeaving(true); void signOut(); }} />
    </View>
  );
}

// ---- 2. Community -----------------------------------------------------------------------------

function CommunityStep({ onDone }: { onDone: () => void }) {
  const { colors } = useTheme();
  const { data } = useSWR<Settings>("/api/user/privacy");
  const [draft, setDraft] = useState<Settings | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => { if (data && !draft) setDraft({ favGenres: data.favGenres, profileVisibility: data.profileVisibility }); }, [data, draft]);
  if (!draft) return <ActivityIndicator color={colors.mutedForeground} />;

  const toggle = (slug: string) =>
    setDraft({ ...draft, favGenres: draft.favGenres.includes(slug) ? draft.favGenres.filter((g) => g !== slug) : [...draft.favGenres, slug] });

  const save = async () => {
    setSaving(true);
    setError(null);
    try {
      await api.patch("/api/user/privacy", draft);
      onDone();
    } catch {
      setError("Couldn't save your choices. Try again, or skip for now.");
      setSaving(false);
    }
  };

  return (
    <View style={styles.step}>
      <View style={styles.intro}>
        <Text variant="poster" accessibilityRole="header">What do you like to{"\u00A0"}read?</Text>
        <Text variant="muted">We{"’"}ll use this to suggest books to start your shelf. Everything else starts on sensible defaults you can change in Settings.</Text>
      </View>
      {error && <Notice tone="error" message={error} />}
      <View style={{ gap: 10 }}>
        <View style={{ gap: 2 }}>
          <Text variant="title">Genres you love</Text>
          <Text variant="muted">Pick as many as you like.</Text>
        </View>
        <View style={styles.chips}>
          {GENRES.map((genre) => <Chip key={genre.slug} label={genre.label} selected={draft.favGenres.includes(genre.slug)} disabled={saving} onPress={() => toggle(genre.slug)} />)}
        </View>
      </View>
      <View style={{ gap: 6 }}>
        <Segmented label="Who can see your profile" options={PROFILE_OPTIONS} value={draft.profileVisibility} onChange={(v) => setDraft({ ...draft, profileVisibility: v })} disabled={saving} />
        <Text variant="small">{PROFILE_HINT[draft.profileVisibility]}</Text>
      </View>
      <View style={styles.foot}>
        <Button title={saving ? "Saving…" : "Continue"} size="lg" loading={saving} onPress={save} />
        <Pressable accessibilityRole="button" disabled={saving} onPress={onDone} hitSlop={8} style={styles.skip}>
          <Text variant="muted">Skip for now</Text>
        </Pressable>
      </View>
    </View>
  );
}

// ---- 3. Ways to start -------------------------------------------------------------------------

function StartStep() {
  const refreshUser = useAuth((s) => s.refreshUser);
  const setPendingPath = useAuth((s) => s.setPendingPath);
  const username = useAuth((s) => s.user?.username);
  const { data: me } = useSWR<{ username: string | null; displayName?: string | null }>("/api/user");
  const [leaving, setLeaving] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  // Blank for a moment after step 1, until /api/user has the new username.
  const name = me ? readerName(me) : username;

  // Onboarding is done: the root layout moves on to the app, which then opens where the reader chose.
  const finish = async (path?: string) => {
    setLeaving(true);
    setProblem(null);
    if (path) setPendingPath(path);
    try {
      await refreshUser();
    } catch {
      setProblem("We couldn’t reach Bookmark. Check your connection and try again.");
      setLeaving(false);
    }
  };

  return (
    <View style={styles.step}>
      <View style={styles.intro}>
        <Text variant="poster" accessibilityRole="header">{name ? `Welcome, ${name}` : "Welcome"}</Text>
        <Text variant="muted">Your profile is ready. Here are a few ways to start.</Text>
      </View>
      <CircleOption onPress={() => finish("/add-book?shelf=STARTED&startCircle=1")} />
      <ListGroup>
        <Option icon={Compass} title="Help me pick my first book" description="Popular books in the genres you picked, and what the Bookmark team and people you follow recommend." onPress={() => finish("/first-book")} />
        <Option icon={BookOpen} title="Add the book you're reading" description="Search by title or author." onPress={() => finish("/add-book?shelf=STARTED")} />
        <Option icon={Upload} title="Import from Goodreads or StoryGraph" description="Bring your shelves, ratings and dates in about a minute." onPress={() => finish("/import")} />
        <GoalOption />
      </ListGroup>
      <View style={styles.foot}>
        {problem && <Notice tone="error" message={problem} />}
        <Button title="Go to my library" size="lg" variant="outline" loading={leaving} onPress={() => finish()} />
      </View>
    </View>
  );
}

// What the landing page promises, so it leads: a card of its own with the brand's edge, above the list of other ways in.
function CircleOption({ onPress }: { onPress: () => void }) {
  const { colors, radii, fonts } = useTheme();
  const title = "Start a reading circle";
  const description = "Read one book with friends: pick it, share one link, and talk about it as you go.";
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${title}, recommended`}
      accessibilityHint={description}
      onPress={onPress}
      style={({ pressed }) => [styles.circle, cardStyle(colors, radii.lg, pressed, colors.muted), { borderColor: `${colors.brandFill}99` }]}
    >
      <UsersRound size={20} strokeWidth={1.75} color={colors.brandText} style={[styles.top, { marginTop: 4 }]} />
      <View style={{ flex: 1, gap: 6 }}>
        <Text style={{ fontFamily: fonts.display, fontSize: 22, lineHeight: 28 }}>{title}</Text>
        <Text variant="muted">{description}</Text>
      </View>
      <ChevronRight size={16} color={colors.mutedForeground} />
    </Pressable>
  );
}

function Option({ icon: Icon, title, description, onPress }: { icon: typeof BookOpen; title: string; description: string; onPress: () => void }) {
  const { colors, fonts } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityHint={description}
      onPress={onPress}
      style={({ pressed }) => [styles.option, pressed && { backgroundColor: colors.muted }]}
    >
      <Icon size={20} strokeWidth={1.75} color={colors.mutedForeground} style={styles.top} />
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={{ fontFamily: fonts.sansMedium }}>{title}</Text>
        <Text variant="muted">{description}</Text>
      </View>
      <ChevronRight size={16} color={colors.mutedForeground} />
    </Pressable>
  );
}

// Sets this year's goal in place.
function GoalOption() {
  const { colors, fonts } = useTheme();
  const year = new Date().getFullYear();
  const [saved, setSaved] = useState<number | null>(null);
  const [saving, setSaving] = useState<number | null>(null);
  const [custom, setCustom] = useState("");
  const [error, setError] = useState<string | null>(null);
  const customRef = useRef(custom);
  customRef.current = custom;

  const save = async (value: number) => {
    if (!Number.isInteger(value) || value < 1 || value > GOAL_BOOKS_MAX) return setError(`Pick a goal between 1 and ${GOAL_BOOKS_MAX} books.`);
    setError(null);
    setSaving(value);
    try {
      // askReminders is ignored here on purpose, as on the web's sign-up: the reader has enough to take in
      // already, and reminders are offered on their third reading day or when they next set a goal (BOO-48).
      await api.post("/api/reading-goal", { year, targetBooks: value });
      setSaved(value);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Couldn't save your goal. Try again.");
    } finally {
      setSaving(null);
    }
  };

  return (
    <View style={styles.goal}>
      <View style={styles.goalHead}>
        <Target size={20} strokeWidth={1.75} color={colors.mutedForeground} style={styles.top} />
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={{ fontFamily: fonts.sansMedium }}>Set a {year} reading goal</Text>
          <Text variant="muted" accessibilityLiveRegion="polite">{saved ? `${saved} books this year. Change it any time.` : "How many books this year?"}</Text>
        </View>
      </View>
      <View style={[styles.chips, styles.goalInset]}>
        {GOAL_PRESETS.map((n) => <Chip key={n} label={saving === n ? "…" : String(n)} selected={saved === n} disabled={saving !== null} onPress={() => save(n)} />)}
        <View style={{ width: 110 }}>
          <TextField label="Other" value={custom} onChangeText={setCustom} keyboardType="number-pad" returnKeyType="done" selectTextOnFocus onSubmitEditing={() => save(parseInt(customRef.current, 10))} style={{ minHeight: 36 }} />
        </View>
        {/* A number pad on iOS has no return key, so Other has its own button. */}
        {custom.trim() !== "" && <Button title="Save" variant="outline" loading={saving === parseInt(custom, 10)} disabled={saving !== null} onPress={() => save(parseInt(customRef.current, 10))} />}
      </View>
      {error && <Text variant="small" style={[styles.goalInset, { color: colors.danger }]}>{error}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  preview: { height: 72 },
  previewBody: { paddingHorizontal: 16, paddingBottom: 16, gap: 10 },
  // The picture rises into the banner, as on a profile.
  previewPhoto: { marginTop: -36 },
  removePhoto: { position: "absolute", right: 0, top: -30 },
  progress: { flexDirection: "row", alignItems: "center", gap: 16, marginBottom: 8 },
  step: { flexGrow: 1, gap: 20 },
  intro: { gap: 6 },
  // The step's way on, at the foot of the screen when the step is short.
  foot: { marginTop: "auto", paddingTop: 8, gap: 8 },
  skip: { alignSelf: "center", paddingVertical: 8 },
  signedInAs: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "center", columnGap: 8 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8, alignItems: "flex-end" },
  circle: { flexDirection: "row", alignItems: "center", gap: 14, paddingHorizontal: 14, paddingVertical: 18 },
  // Lined up with ListGroup's hairlines, which start past a 20pt icon.
  option: { flexDirection: "row", alignItems: "center", gap: 14, padding: 14 },
  goal: { padding: 14, gap: 12 },
  goalHead: { flexDirection: "row", gap: 14 },
  goalInset: { marginLeft: 34 },
  // An icon beside two lines sits by the first.
  top: { alignSelf: "flex-start", marginTop: 1 },
});
