import { useEffect, useRef, useState, type ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { AuthHead } from "@/components/auth/AuthHead";
import { Button } from "@/components/ui/Button";
import { Notice } from "@/components/ui/Notice";
import { Screen } from "@/components/ui/Screen";
import { Text } from "@/components/ui/Text";
import { signInProblem } from "@/lib/auth";

// Emails take a moment, and the server only sends an address a few an hour.
const RESEND_AFTER_MS = 30_000;

interface CheckInboxProps {
  message: string;
  note: string;
  // Sends the same email again.
  onResend: () => Promise<unknown>;
  resentMessage?: string;
  onChangeEmail: () => void;
  // Something that went wrong with one of `children`; sending again clears it.
  problem?: string | null;
  children?: ReactNode;
}

// After creating an account, or asking for a sign-in or reset link: one calm message, then what to do next.
export function CheckInbox({ message, note, onResend, resentMessage = "Sent again. Only the newest link works.", onChangeEmail, problem, children }: CheckInboxProps) {
  const [sending, setSending] = useState(false);
  const [resent, setResent] = useState(false);
  const [waiting, setWaiting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const wrong = problem ?? error;

  const resend = async () => {
    setSending(true);
    setError(null);
    setResent(false);
    try {
      await onResend();
      setResent(true);
      setWaiting(true);
      timer.current = setTimeout(() => setWaiting(false), RESEND_AFTER_MS);
    } catch (e) {
      setError(signInProblem(e));
    } finally {
      setSending(false);
    }
  };

  return (
    <Screen edges={["left", "right"]}>
      <AuthHead title="Check your inbox" />
      <Text style={{ lineHeight: 24 }}>{message}</Text>
      <Text variant="muted">{note}</Text>
      {wrong ? <Notice tone="error" message={wrong} /> : resent ? <Notice message={resentMessage} /> : null}
      <View style={styles.actions}>
        {children}
        <Button title="Send it again" variant={children ? "ghost" : "outline"} style={children ? styles.link : undefined} loading={sending} disabled={waiting} onPress={resend} />
        <Button title="Use a different email" variant="ghost" style={styles.link} onPress={onChangeEmail} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  actions: { gap: 8, marginTop: 8 },
  link: { alignSelf: "flex-start", paddingHorizontal: 0 },
});
