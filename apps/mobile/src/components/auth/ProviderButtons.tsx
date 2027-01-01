import { useEffect, useState, type ReactNode } from "react";
import { Platform, StyleSheet, View } from "react-native";
import * as AppleAuthentication from "expo-apple-authentication";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { ApiError } from "@/lib/api";
import { appleCredential, appleSignInAvailable } from "@/lib/appleSignIn";
import { signInWithAppleToken, signInWithGoogleToken, useAuth } from "@/lib/auth";
import { googleIdToken, googleSignInAvailable } from "@/lib/googleSignIn";
import { useTheme } from "@/lib/theme";

// Which of them this build and phone can offer. Apple's is only on iPhone; Google's needs a build with its native
// module (lib/googleSignIn.native.ts).
export function useProviders() {
  const [apple, setApple] = useState(false);
  useEffect(() => {
    void appleSignInAvailable().then(setApple);
  }, []);
  return { apple, google: googleSignInAvailable, any: apple || googleSignInAvailable };
}

// Continue with Apple and Google. On sign-in they come second, under a rule with "or" in it; where an account is
// made they `lead`. `children` (the email way in) go under them, and stay when neither is offered. Apple's button
// is Apple's own, as its guidelines ask. Errors go to the screen's notice through onError.
export function ProviderButtons({ onError, lead = false, children }: { onError: (message: string | null) => void; lead?: boolean; children?: ReactNode }) {
  const { scheme, colors } = useTheme();
  const completeSignIn = useAuth((s) => s.completeSignIn);
  const { apple, google, any } = useProviders();
  const [busy, setBusy] = useState<"apple" | "google" | null>(null);

  if (!any && !children) return null;

  const run = async (which: "apple" | "google", go: () => Promise<boolean>) => {
    onError(null);
    setBusy(which);
    try {
      await go();
    } catch (error) {
      onError(error instanceof ApiError ? error.message : `${which === "apple" ? "Sign in with Apple" : "Google sign-in"} didn't work. Try again.`);
    } finally {
      setBusy(null);
    }
  };

  const withApple = () =>
    run("apple", async () => {
      const credential = await appleCredential();
      if (!credential) return false;
      await completeSignIn(await signInWithAppleToken(credential.identityToken, credential.nonce, credential.fullName));
      return true;
    });

  const withGoogle = () =>
    run("google", async () => {
      const idToken = await googleIdToken();
      if (!idToken) return false;
      await completeSignIn(await signInWithGoogleToken(idToken));
      return true;
    });

  return (
    <View style={styles.wrap}>
      {!lead && (
        <View style={styles.or} accessibilityRole="text" accessibilityLabel="or">
          <View style={[styles.rule, { backgroundColor: colors.border }]} />
          <Text variant="small">or</Text>
          <View style={[styles.rule, { backgroundColor: colors.border }]} />
        </View>
      )}
      {apple && Platform.OS === "ios" && (
        <AppleAuthentication.AppleAuthenticationButton
          buttonType={AppleAuthentication.AppleAuthenticationButtonType.CONTINUE}
          buttonStyle={scheme === "dark" ? AppleAuthentication.AppleAuthenticationButtonStyle.WHITE : AppleAuthentication.AppleAuthenticationButtonStyle.BLACK}
          cornerRadius={12}
          style={styles.apple}
          onPress={() => { if (!busy) void withApple(); }}
        />
      )}
      {google && <Button title="Continue with Google" size="lg" variant={lead ? "inverse" : "outline"} loading={busy === "google"} onPress={withGoogle} />}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 12 },
  or: { flexDirection: "row", alignItems: "center", gap: 12, marginVertical: 4 },
  rule: { flex: 1, height: StyleSheet.hairlineWidth },
  apple: { height: 52, width: "100%" },
});
