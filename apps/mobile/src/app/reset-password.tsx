import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { PASSWORD_MIN, passwordSchema } from "@bookmark/shared/authSchemas";
import { AuthHead } from "@/components/auth/AuthHead";
import { DeadLink } from "@/components/auth/DeadLink";
import { Button } from "@/components/ui/Button";
import { Notice } from "@/components/ui/Notice";
import { Screen } from "@/components/ui/Screen";
import { TextField } from "@/components/ui/TextField";
import { ApiError } from "@/lib/api";
import { resetPassword, signInProblem, signInWithPassword, useAuth } from "@/lib/auth";

// https://<site>/reset-password, from the "reset your password" email, handed to the app as a universal or
// app link (apps/web/lib/appLinks.ts). Saves the new password, then signs in with it.
export default function ResetPassword() {
  const { token, email } = useLocalSearchParams<{ token?: string; email?: string }>();
  const completeSignIn = useAuth((s) => s.completeSignIn);
  const [password, setPassword] = useState("");
  // The password saved on the server. The link is spent by then, so trying again only signs in.
  const [saved, setSaved] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [dead, setDead] = useState(!token || !email);

  if (dead || !token || !email) {
    return (
      <Screen>
        <DeadLink message={"It has expired or already been used. Each one works once, for an hour."} email={email} newLink={{ title: "Email me a new link", to: "/forgot-password" }} />
      </Screen>
    );
  }

  const submit = async () => {
    const parsed = passwordSchema.safeParse(password);
    if (!parsed.success) return setFieldError(parsed.error.issues[0]?.message ?? "Choose a new password.");
    setBusy(true);
    setFieldError(null);
    setProblem(null);
    let done = saved;
    try {
      if (!done) {
        await resetPassword(email, token, parsed.data);
        done = parsed.data;
        setSaved(done);
      }
      await completeSignIn(await signInWithPassword(email, done));
      router.replace("/");
    } catch (e) {
      // The password was checked above, so a refusal here is the link.
      if (!done && e instanceof ApiError && e.status === 400) return setDead(true);
      setProblem(done ? `Your new password is saved, but we couldn’t sign you in. ${signInProblem(e)}` : signInProblem(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen>
      <AuthHead title="Set a new password" lede={`For ${email}`} />
      {problem && <Notice tone="error" message={problem} />}
      <View style={styles.form}>
        {!saved && (
          <TextField
            label="New password"
            value={password}
            onChangeText={(t) => { setPassword(t); setFieldError(null); setProblem(null); }}
            secureTextEntry
            autoFocus
            autoComplete="new-password"
            textContentType="newPassword"
            returnKeyType="go"
            onSubmitEditing={submit}
            error={fieldError}
            hint={`At least ${PASSWORD_MIN} characters`}
          />
        )}
        <Button title={saved ? "Sign in" : "Save and sign in"} size="lg" loading={busy} onPress={submit} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  form: { gap: 14 },
});
