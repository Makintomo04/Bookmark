import { consumeVerificationToken } from "@/lib/emailVerification";
import { clientIp, rateLimit, tooManyRequestsMessage } from "@/lib/rateLimit";
import { mobileAuthError, mobileSignInResponse } from "@/lib/mobileSignIn";

// The app opened a "confirm your email" link (/verify-email is one of the addresses the phone hands to it):
// confirm the address and sign in, as the button on the web's page does.
export async function POST(req: Request) {
  const limit = rateLimit(`verify:ip:${clientIp(req.headers)}`, 20, 15 * 60 * 1000);
  if (!limit.ok) return mobileAuthError(tooManyRequestsMessage, 429);
  const body = await req.json().catch(() => null);
  if (typeof body?.email !== "string" || typeof body?.token !== "string") return mobileAuthError("This confirmation link is incomplete.", 400);
  const user = await consumeVerificationToken(body.email, body.token);
  if (!user) return mobileAuthError("This confirmation link has expired or already been used.", 401);
  return mobileSignInResponse(user, { platform: body?.platform });
}
