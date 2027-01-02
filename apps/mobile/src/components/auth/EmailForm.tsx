import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { emailSchema } from "@bookmark/shared/authSchemas";
import { AuthHead } from "@/components/auth/AuthHead";
import { Button } from "@/components/ui/Button";
import { Notice } from "@/components/ui/Notice";
import { Screen } from "@/components/ui/Screen";
import { TextField } from "@/components/ui/TextField";
import { signInProblem, useTypedEmail } from "@/lib/auth";

interface EmailFormProps {
  title: string;
  lede: string;
  action: string;
  send: (email: string) => Promise<unknown>;
  onSent: (email: string) => void;
}

// A screen that only needs an address, to email a link to it (a sign-in link, a password reset).
export function EmailForm({ title, lede, action, send, onSent }: EmailFormProps) {
  const { email, setEmail } = useTypedEmail();
  const [busy, setBusy] = useState(false);
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);

  const submit = async () => {
    const parsed = emailSchema.safeParse(email);
    if (!parsed.success) return setFieldError(parsed.error.issues[0]?.message ?? "Enter a valid email address.");
    setBusy(true);
    setFieldError(null);
    setProblem(null);
    try {
      await send(parsed.data);
      onSent(parsed.data);
    } catch (e) {
      setProblem(signInProblem(e));
      setBusy(false);
    }
  };

  return (
    <Screen edges={["left", "right"]}>
      <AuthHead title={title} lede={lede} />
      {problem && <Notice tone="error" message={problem} />}
      <View style={styles.form}>
        <TextField
          label="Email"
          value={email}
          onChangeText={(t) => { setEmail(t); setFieldError(null); setProblem(null); }}
          autoCapitalize="none"
          autoComplete="email"
          keyboardType="email-address"
          returnKeyType="send"
          onSubmitEditing={submit}
          error={fieldError}
        />
        <Button title={action} size="lg" loading={busy} onPress={submit} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  form: { gap: 16 },
});
