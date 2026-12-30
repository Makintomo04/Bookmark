import { useState } from "react";
import { EMAIL_NOT_VERIFIED } from "@bookmark/shared/authSchemas";
import { CheckInbox } from "@/components/auth/CheckInbox";
import { Button } from "@/components/ui/Button";
import { ApiError } from "@/lib/api";
import { resendConfirmation, signInProblem, signInWithPassword, useAuth } from "@/lib/auth";

// Waiting for the address to be confirmed, after signing up or signing in too soon. Opening the link on this
// phone signs the reader in (src/app/verify-email.tsx). If they opened it somewhere else, "I've confirmed it"
// signs in with the password they've just typed, so nobody types it twice.
export function ConfirmInbox({ email, password, onChangeEmail }: { email: string; password: string; onChangeEmail: () => void }) {
  const completeSignIn = useAuth((s) => s.completeSignIn);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const signIn = async () => {
    setBusy(true);
    setProblem(null);
    try {
      await completeSignIn(await signInWithPassword(email, password));
    } catch (e) {
      const unconfirmed = e instanceof ApiError && e.body.code === EMAIL_NOT_VERIFIED;
      // Signing up again before confirming keeps the first password, so this one can be wrong.
      const otherPassword = e instanceof ApiError && e.status === 401;
      setProblem(
        unconfirmed ? "That email isn’t confirmed yet. Open the link we sent first."
        : otherPassword ? "This isn’t the password you first signed up with. Open the link on this phone and you won’t need it."
        : signInProblem(e),
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <CheckInbox
      message={`We sent a link to ${email}. Open it on this phone to confirm your email and sign in.`}
      note={"It expires in 24 hours. Can’t find it? Check your spam folder."}
      onResend={() => {
        setProblem(null);
        return resendConfirmation(email);
      }}
      onChangeEmail={onChangeEmail}
      problem={problem}
    >
      <Button title={"I’ve confirmed it"} variant="outline" loading={busy} onPress={signIn} />
    </CheckInbox>
  );
}
