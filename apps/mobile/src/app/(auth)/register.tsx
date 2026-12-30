import { useRef, useState } from "react";
import { StyleSheet, View, type TextInputInstance } from "react-native";
import { router } from "expo-router";
import { PASSWORD_MIN, registerSchema } from "@bookmark/shared/authSchemas";
import { AuthHead } from "@/components/auth/AuthHead";
import { ConfirmInbox } from "@/components/auth/ConfirmInbox";
import { Terms } from "@/components/auth/Terms";
import { Button } from "@/components/ui/Button";
import { Notice } from "@/components/ui/Notice";
import { Screen } from "@/components/ui/Screen";
import { Text } from "@/components/ui/Text";
import { TextField } from "@/components/ui/TextField";
import { ApiError } from "@/lib/api";
import { register, signInProblem, useTypedEmail } from "@/lib/auth";
import { useStart } from "@/lib/start";
import { useTheme } from "@/lib/theme";

// Creating an account with an email and password, from "Save your place" (which offers Google and Apple itself).
// The web's /api/register emails a confirmation link; opening it signs the reader in (ConfirmInbox).
export default function Register() {
  const { colors } = useTheme();
  const emailRef = useRef<TextInputInstance>(null);
  const passwordRef = useRef<TextInputInstance>(null);
  const { email, setEmail } = useTypedEmail();
  const { held, invite } = useStart();
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [wrong, setWrong] = useState<{ email?: string; password?: string }>({});
  const [error, setError] = useState<string | null>(null);
  // The address has an account already, so signing in is the way on.
  const [exists, setExists] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);

  const typed = () => {
    setWrong({});
    setError(null);
    setExists(false);
  };

  const submit = async () => {
    typed();
    const parsed = registerSchema.safeParse({ email, password });
    if (!parsed.success) {
      // Every problem at once, each by its own field.
      const first = (field: "email" | "password") => parsed.error.issues.find((issue) => issue.path[0] === field)?.message;
      const next = { email: first("email"), password: first("password") };
      setWrong(next);
      return (next.email ? emailRef : passwordRef).current?.focus();
    }
    setBusy(true);
    try {
      await register(parsed.data.email, parsed.data.password, invite);
      setSentTo(parsed.data.email.toLowerCase());
    } catch (e) {
      if (e instanceof ApiError && e.status === 409) setExists(true);
      else setError(signInProblem(e));
    } finally {
      setBusy(false);
    }
  };

  if (sentTo) return <ConfirmInbox email={sentTo} password={password} onChangeEmail={() => setSentTo(null)} />;

  return (
    <Screen edges={["left", "right"]}>
      <AuthHead title="Create your account" lede={held ? `Free, and ${held.book.title} goes on your shelf.` : "Free, with stats, goals and reading circles."} />
      {exists ? (
        <Notice
          tone="error"
          message={
            <>
              There{"\u2019"}s already an account with this email.{" "}
              <Text accessibilityRole="link" style={[styles.noticeLink, { color: colors.foreground }]} onPress={() => router.replace("/sign-in")}>Sign in</Text> instead.
            </>
          }
        />
      ) : error ? (
        <Notice tone="error" message={error} />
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
          error={wrong.email}
        />
        <TextField
          ref={passwordRef}
          label="Password"
          value={password}
          onChangeText={(t) => { setPassword(t); typed(); }}
          secureTextEntry
          autoComplete="new-password"
          textContentType="newPassword"
          returnKeyType="go"
          onSubmitEditing={submit}
          error={wrong.password}
          hint={`At least ${PASSWORD_MIN} characters`}
        />
        <Button title="Create account" size="lg" loading={busy} onPress={submit} />
      </View>
      <Terms />
      <View style={styles.footer}>
        <Text variant="muted">Already have an account?</Text>
        <Button title="Sign in" variant="ghost" onPress={() => router.replace("/sign-in")} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  form: { gap: 14 },
  // Pinned to the foot of the screen when the form is short.
  footer: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 4, marginTop: "auto", paddingTop: 16 },
  // With a colour of its own (above): Android leaves the underline off words the sentence's own colour.
  noticeLink: { fontSize: 14, lineHeight: 20, textDecorationLine: "underline" },
});
