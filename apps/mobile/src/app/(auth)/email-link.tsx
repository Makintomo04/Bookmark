import { useState } from "react";
import { CheckInbox } from "@/components/auth/CheckInbox";
import { EmailForm } from "@/components/auth/EmailForm";
import { requestEmailLink } from "@/lib/auth";

// Sign in with a link instead of a password. The link opens the app (src/app/open/signin.tsx) and
// creates the account if there isn't one, like the web's.
export default function EmailLink() {
  const [sentTo, setSentTo] = useState<string | null>(null);
  if (sentTo) {
    return (
      <CheckInbox
        message={`We sent a sign-in link to ${sentTo}. Open it on this phone.`}
        note={"It works once and expires in 1 hour. Can’t find it? Check your spam folder. No account yet? The link creates one."}
        onResend={() => requestEmailLink(sentTo)}
        onChangeEmail={() => setSentTo(null)}
      />
    );
  }
  return <EmailForm title="Sign in with a link" lede={"We’ll email you a link that signs you in. No password needed."} action="Email me a link" send={requestEmailLink} onSent={setSentTo} />;
}
