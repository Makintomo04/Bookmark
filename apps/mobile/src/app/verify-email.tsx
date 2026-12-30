import { EmailLinkLanding } from "@/components/auth/EmailLinkLanding";

// https://<site>/verify-email, the "confirm your email" link from signing up, handed to the app as a
// universal or app link (apps/web/lib/appLinks.ts). Confirming signs the reader in, as on the web.
export default function VerifyEmail() {
  return <EmailLinkLanding kind="confirm" />;
}
