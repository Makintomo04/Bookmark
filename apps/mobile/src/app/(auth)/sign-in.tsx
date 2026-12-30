import { useRef, useState } from "react";
import { Pressable, StyleSheet, View, type TextInputInstance } from "react-native";
import { Mail } from "lucide-react-native";
import { router } from "expo-router";
import { EMAIL_NOT_VERIFIED } from "@bookmark/shared/authSchemas";
import { LeaningShelf } from "@/components/auth/LeaningShelf";
import { ConfirmInbox } from "@/components/auth/ConfirmInbox";
import { ProviderButtons } from "@/components/auth/ProviderButtons";
import { Button } from "@/components/ui/Button";
import { Notice } from "@/components/ui/Notice";
import { Screen } from "@/components/ui/Screen";
import { Text } from "@/components/ui/Text";
import { TextField } from "@/components/ui/TextField";
import { ApiError } from "@/lib/api";
import { resendConfirmation, signInProblem, signInWithPassword, useAuth, useTypedEmail } from "@/lib/auth";
import { useTheme } from "@/lib/theme";

// What went wrong, for the message above the form. A wrong password and an unconfirmed email each come with
// the way past them; anything else is the server's own words.
type Problem = { kind: "mismatch" } | { kind: "unconfirmed" } | { kind: "other"; message: string };

export default function SignIn() {
  const { colors } = useTheme();
  const completeSignIn = useAuth((s) => s.completeSignIn);
  const emailRef = useRef<TextInputInstance>(null);
  const passwordRef = useRef<TextInputInstance>(null);
  const { email, setEmail } = useTypedEmail();
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [missing, setMissing] = useState<{ email?: string; password?: string }>({});
  const [problem, setProblem] = useState<Problem | null>(null);
  const [resending, setResending] = useState(false);
  // A new confirmation link is on its way to them.
  const [confirming, setConfirming] = useState(false);

  // Whatever was wrong, typing again is the answer to it.
  const typed = () => {
    setMissing({});
    setProblem(null);
  };

  const submit = async () => {
    const blank = { ...(!email.trim() && { email: "Enter your email." }), ...(!password && { password: "Enter your password." }) };
    setMissing(blank);
    setProblem(null);
    if (blank.email) return emailRef.current?.focus();
    if (blank.password) return passwordRef.current?.focus();
    setBusy(true);
    try {
      await completeSignIn(await signInWithPassword(email.trim(), password));
    } catch (e) {
      if (e instanceof ApiError && e.body.code === EMAIL_NOT_VERIFIED) setProblem({ kind: "unconfirmed" });
      else if (e instanceof ApiError && e.status === 401) setProblem({ kind: "mismatch" });
      else setProblem({ kind: "other", message: signInProblem(e) });
    } finally {
      setBusy(false);
    }
  };

  const resend = async () => {
    setResending(true);
    try {
      await resendConfirmation(email.trim());
      setConfirming(true);
      setProblem(null);
    } catch (e) {
      setProblem({ kind: "other", message: signInProblem(e) });
    } finally {
      setResending(false);
    }
  };

  if (confirming) return <ConfirmInbox email={email.trim()} password={password} onChangeEmail={() => setConfirming(false)} />;

  return (
    <Screen edges={["left", "right"]}>
      <LeaningShelf />
      <Text variant="poster" accessibilityRole="header" maxFontSizeMultiplier={1.3}>Welcome back</Text>
      {problem?.kind === "mismatch" ? (
        <Notice
          tone="error"
          message={
            <>
              That email and password don{"\u2019"}t match.{" "}
              <Text accessibilityRole="link" style={[styles.link, { color: colors.foreground }]} onPress={() => router.push("/forgot-password")}>Reset your password</Text>, or email yourself a sign-in link. That also works if you signed up with Google or GitHub.
            </>
          }
        />
      ) : problem?.kind === "unconfirmed" ? (
        <View style={{ gap: 4 }}>
          <Notice tone="error" message="Confirm your email first, with the link we sent when you signed up." />
          <Button title="Send the link again" variant="ghost" loading={resending} style={{ alignSelf: "flex-start", paddingHorizontal: 0 }} onPress={resend} />
        </View>
      ) : problem ? (
        <Notice tone="error" message={problem.message} />
      ) : null}
      <View style={styles.form}>
        <TextField
          ref={emailRef}
          label="Email"
          value={email}
          onChangeText={(t) => { setEmail(t); typed(); }}
          autoCapitalize="none"
          autoComplete="email"
          keyboardType="email-address"
          textContentType="username"
          returnKeyType="next"
          onSubmitEditing={() => passwordRef.current?.focus()}
          error={missing.email}
        />
        <TextField
          ref={passwordRef}
          label="Password"
          value={password}
          onChangeText={(t) => { setPassword(t); typed(); }}
          secureTextEntry
          autoComplete="current-password"
          textContentType="password"
          returnKeyType="go"
          onSubmitEditing={submit}
          error={missing.password}
        />
        <Pressable accessibilityRole="link" hitSlop={10} onPress={() => router.push("/forgot-password")} style={styles.forgot}>
          <Text variant="muted" style={styles.underlined}>Forgot your password?</Text>
        </Pressable>
        <Button title="Sign in" size="lg" loading={busy} onPress={submit} />
      </View>
      <ProviderButtons onError={(message) => setProblem(message ? { kind: "other", message } : null)}>
        <Button title="Email me a sign-in link instead" size="lg" variant="outline" icon={<Mail size={18} color={colors.foreground} />} onPress={() => router.push("/email-link")} />
      </ProviderButtons>
      <View style={styles.footer}>
        <Text variant="muted">New here?</Text>
        <Button title="Get started" variant="ghost" onPress={() => router.dismissTo("/pick")} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  form: { gap: 14 },
  forgot: { alignSelf: "flex-end", marginTop: -4 },
  underlined: { textDecorationLine: "underline" },
  // Inside the message, at its size. With a colour of its own (above): Android leaves the underline off words
  // the sentence's own colour.
  link: { fontSize: 14, lineHeight: 20, textDecorationLine: "underline" },
  // Pinned to the foot of the screen when the form is short.
  footer: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 4, marginTop: "auto", paddingTop: 16 },
});
