import { useEffect, useRef, useState } from "react";
import { ActivityIndicator, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { inAppPath } from "@bookmark/shared/appPaths";
import { AuthHead } from "@/components/auth/AuthHead";
import { DeadLink } from "@/components/auth/DeadLink";
import { Button } from "@/components/ui/Button";
import { Notice } from "@/components/ui/Notice";
import { Screen } from "@/components/ui/Screen";
import { Text } from "@/components/ui/Text";
import { ApiError } from "@/lib/api";
import { confirmEmail, signInProblem, signInWithEmailLink, useAuth } from "@/lib/auth";
import { setInvite } from "@/lib/start";
import { useTheme } from "@/lib/theme";

// Where the emailed links that sign a reader in open the app. Both spend their token once, so a link that
// didn't work gets a way to a new one, and only a dropped connection gets to try the same one again.
//   signin:  https://<site>/open/signin, or bookmark://signin/link from the button on that web page
//   confirm: https://<site>/verify-email, from signing up; it may carry where they were headed (an invite)
const KINDS = {
  signin: {
    spend: signInWithEmailLink,
    dead: "It has expired or already been used. Each link works once, for an hour.",
    newLink: { title: "Email me a new link", to: "/email-link" },
  },
  confirm: {
    spend: confirmEmail,
    dead: "It has expired or already been used. If you’ve confirmed your email before, sign in as usual. If not, sign in and we’ll offer you a new link.",
    newLink: { title: "Sign in", to: "/sign-in" },
  },
} as const;

export function EmailLinkLanding({ kind = "signin" }: { kind?: keyof typeof KINDS }) {
  const { token, email, callbackUrl } = useLocalSearchParams<{ token?: string; email?: string; callbackUrl?: string }>();
  const completeSignIn = useAuth((s) => s.completeSignIn);
  const { colors } = useTheme();
  const { spend, dead, newLink } = KINDS[kind];
  // `retry` is a failure the same link can get past (no signal, too many tries); `dead` is one it can't.
  const [failed, setFailed] = useState<{ message: string; retry: boolean } | null>(null);
  const [attempt, setAttempt] = useState(0);
  const started = useRef(-1);

  useEffect(() => {
    if (started.current === attempt) return;
    started.current = attempt;
    if (!token || !email) {
      setFailed({ message: "Part of its address is missing. Try tapping it in the email again.", retry: false });
      return;
    }
    setFailed(null);
    spend(email, token)
      .then(async (response) => {
        await completeSignIn(response);
        const next = inAppPath(callbackUrl);
        if (next) setInvite(next);
        router.replace("/");
      })
      .catch((e) => {
        const spent = e instanceof ApiError && (e.status === 400 || e.status === 401);
        setFailed(spent ? { message: dead, retry: false } : { message: signInProblem(e), retry: true });
      });
  }, [attempt, token, email, callbackUrl, spend, dead, completeSignIn]);

  return (
    <Screen>
      {failed?.retry ? (
        <View style={{ gap: 16 }}>
          <AuthHead title={"We couldn’t sign you in"} />
          <Notice tone="error" message={failed.message} />
          <Button title="Try again" onPress={() => setAttempt((n) => n + 1)} />
        </View>
      ) : failed ? (
        <DeadLink message={failed.message} email={email} newLink={newLink} />
      ) : (
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center", gap: 12 }}>
          <ActivityIndicator color={colors.mutedForeground} />
          <Text variant="muted">{kind === "confirm" ? "Confirming your email…" : "Signing you in…"}</Text>
        </View>
      )}
    </Screen>
  );
}
