import { useState } from "react";
import { CheckInbox } from "@/components/auth/CheckInbox";
import { EmailForm } from "@/components/auth/EmailForm";
import { requestPasswordReset } from "@/lib/auth";

// Asking for a password reset. The emailed link opens src/app/reset-password.tsx. An account made with
// Google or GitHub has no password, and gets an email saying how it signs in instead.
export default function ForgotPassword() {
  const [sentTo, setSentTo] = useState<string | null>(null);
  if (sentTo) {
    return (
      <CheckInbox
        message={`If ${sentTo} has an account, we’ve sent it an email. Open the link on this phone to set a new password.`}
        note={"The link works once and expires in 1 hour. Can’t find it? Check your spam folder."}
        onResend={() => requestPasswordReset(sentTo)}
        resentMessage="If there’s an account, another email is on its way. Only the newest link works."
        onChangeEmail={() => setSentTo(null)}
      />
    );
  }
  return <EmailForm title="Forgot your password?" lede={"We’ll email you a link to set a new one."} action="Send reset link" send={requestPasswordReset} onSent={setSentTo} />;
}
