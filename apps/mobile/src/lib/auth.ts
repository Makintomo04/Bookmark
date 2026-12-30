import { Platform } from "react-native";
import { create } from "zustand";
import { mutate } from "swr";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { ApiError, SUSPENDED, api, clearTokens, postPublic, saveTokens, setSessionEndedHandler, storedRefreshToken, type TokenResponse } from "@/lib/api";
import { sendQueuedProgress } from "@/lib/books";
import { clearOffline, loadOffline } from "@/lib/offline";
import { endPurchases } from "@/lib/purchases";
import { clearShareCards } from "@/lib/shareCards";
import { currentPushToken } from "@/lib/push";
import { clearStart, loadStart } from "@/lib/start";

// Who's signed in. The root layout shows the sign-in screens, onboarding or the app from `status` and
// `user.onboarded` (src/app/_layout.tsx).

export interface SessionUser {
  id: string;
  email: string | null;
  username: string | null;
  // Has a username and a colour, the web's test for finished onboarding.
  onboarded: boolean;
}

export interface SignInResponse extends TokenResponse {
  isNewUser: boolean;
  user: SessionUser;
}

type Status = "loading" | "signedOut" | "signedIn";

interface AuthState {
  status: Status;
  user: SessionUser | null;
  // Why the app signed itself out (a suspension), shown on the welcome screen until the next sign-in.
  notice: string | null;
  // Where to go once the app (tabs) has mounted, e.g. the choice made at the end of onboarding. Navigating
  // straight away would happen before the root layout swaps onboarding for the app.
  pendingPath: string | null;
  setPendingPath(path: string | null): void;
  restore(): Promise<void>;
  completeSignIn(response: SignInResponse): Promise<void>;
  refreshUser(): Promise<void>;
  signOut(): Promise<void>;
}

const platform = Platform.OS === "ios" || Platform.OS === "android" ? Platform.OS : null;

// /api/user is the web's own "who am I", sanitised on the server.
type ApiUser = { id: string; email: string | null; username: string | null; favColour: string | null };
const sessionUserOf = (u: ApiUser): SessionUser => ({ id: u.id, email: u.email, username: u.username, onboarded: !!u.username && !!u.favColour });

// The last signed-in reader, so the app opens offline. Not a secret: the refresh token is what signs in.
const USER_KEY = "bookmark.user";
const rememberUser = (user: SessionUser) => AsyncStorage.setItem(USER_KEY, JSON.stringify(user));
const lastUser = async (): Promise<SessionUser | null> => {
  try {
    const raw = await AsyncStorage.getItem(USER_KEY);
    return raw ? (JSON.parse(raw) as SessionUser) : null;
  } catch {
    return null;
  }
};

// Forget everything cached for the last account, including the shelves kept for offline (lib/offline.ts).
const clearCache = async () => {
  await AsyncStorage.removeItem(USER_KEY);
  clearShareCards();
  clearOffline();
  await mutate(() => true, undefined, { revalidate: false });
};

// Signing out deletes progress still waiting to be sent, so it gets a few seconds to go first.
const SEND_BEFORE_SIGN_OUT_MS = 5000;

export const useAuth = create<AuthState>()((set, get) => ({
  status: "loading",
  user: null,
  notice: null,
  pendingPath: null,
  setPendingPath: (pendingPath) => set({ pendingPath }),

  async restore() {
    await loadStart();
    if (!(await storedRefreshToken())) return set({ status: "signedOut", user: null });
    try {
      const user = sessionUserOf(await api.get<ApiUser>("/api/user"));
      await rememberUser(user);
      await loadOffline(user.id);
      set({ status: "signedIn", user });
    } catch (error) {
      // The session was ended (signed out elsewhere, account deleted): sign in again.
      if (error instanceof ApiError && error.status === 401) return set({ status: "signedOut", user: null });
      // Suspended while the app was closed: apiFetch has dropped the tokens; say why on the welcome screen
      // (the server's message says until when, why, and who to email).
      if (error instanceof ApiError && error.status === 403 && error.body?.code === SUSPENDED) {
        await clearCache();
        return set({ status: "signedOut", user: null, notice: error.message });
      }
      // Offline: carry on as the last reader seen, with their shelves as kept on the phone (lib/offline.ts);
      // screens retry when the connection is back.
      const cached = await lastUser();
      if (cached) await loadOffline(cached.id);
      set(cached ? { status: "signedIn", user: cached } : { status: "signedOut", user: null });
    }
  },

  async completeSignIn(response) {
    // An emailed link can sign in someone other than the reader who's here: sign them out properly first, so
    // nothing of theirs is left on the phone.
    const current = get().user;
    if (current && current.id !== response.user.id) await get().signOut();
    await saveTokens(response);
    await rememberUser(response.user);
    await loadOffline(response.user.id);
    useTypedEmail.setState({ email: "" });
    set({ status: "signedIn", user: response.user, notice: null });
  },

  async refreshUser() {
    if (get().status !== "signedIn") return;
    const me = await api.get<ApiUser>("/api/user");
    // The screens read the same answer, or the library opens on who they were before onboarding.
    void mutate("/api/user", me, { revalidate: false });
    const user = sessionUserOf(me);
    await rememberUser(user);
    set({ user });
  },

  async signOut() {
    await Promise.race([sendQueuedProgress(), new Promise((resolve) => setTimeout(resolve, SEND_BEFORE_SIGN_OUT_MS))]).catch(() => {});
    const refreshToken = await storedRefreshToken();
    const pushToken = currentPushToken();
    // Best effort: the phone is signed out even if the server can't be reached.
    await postPublic("/api/mobile/auth/sign-out", { refreshToken, pushToken }).catch(() => {});
    await endPurchases();
    await clearTokens();
    await clearCache();
    // A place still waiting for a shelf was theirs. Backing out of setup (a mistyped email) keeps it.
    if (get().user?.onboarded) clearStart();
    set({ status: "signedOut", user: null, pendingPath: null });
  },
}));

setSessionEndedHandler((message) => {
  if (useAuth.getState().status === "signedIn") {
    void clearTokens().then(clearCache);
    useAuth.setState({ status: "signedOut", user: null, notice: message ?? null });
  }
});

// ---- Signing in -------------------------------------------------------------------------------

// The email typed on any signed-out screen, so moving between them (sign in, create an account, a link
// instead, a reset) never asks for it twice. In memory only, and dropped once someone's signed in.
export const useTypedEmail = create<{ email: string; setEmail(email: string): void }>()((set) => ({
  email: "",
  setEmail: (email) => set({ email }),
}));

// What to tell the reader when a sign-in request fails: the server's words, or that it wasn't reached.
export const signInProblem = (error: unknown) =>
  error instanceof ApiError ? error.message : "We couldn't reach Bookmark. Check your connection and try again.";

export const signInWithPassword = (email: string, password: string) =>
  postPublic<SignInResponse>("/api/mobile/auth/password", { email, password, platform });

export const requestEmailLink = (email: string) => postPublic<{ sent: true }>("/api/mobile/auth/magic-link", { email });

export const signInWithEmailLink = (email: string, token: string) =>
  postPublic<SignInResponse>("/api/mobile/auth/magic-link/verify", { email, token, platform });

export const signInWithGoogleToken = (idToken: string) => postPublic<SignInResponse>("/api/mobile/auth/google", { idToken, platform });

export const signInWithAppleToken = (identityToken: string, nonce: string, fullName: string | null) =>
  postPublic<SignInResponse>("/api/mobile/auth/apple", { identityToken, nonce, fullName, platform });

// Registration is the web's own route: it emails a confirmation link, which signs the reader in when it
// opens the app (src/app/verify-email.tsx).
// `next` (an invite) rides in the link too, so it still leads there if they open it on another device.
export const register = (email: string, password: string, next?: string | null) =>
  postPublic<{ resent?: boolean }>("/api/register", { email, password, callbackUrl: next ?? undefined });

export const confirmEmail = (email: string, token: string) =>
  postPublic<SignInResponse>("/api/mobile/auth/verify-email", { email, token, platform });

export const resendConfirmation = (email: string) => postPublic("/api/auth/resend-verification", { email });

// Forgotten passwords: the web's own routes. The emailed link opens src/app/reset-password.tsx.
export const requestPasswordReset = (email: string) => postPublic("/api/auth/forgot-password", { email });

export const resetPassword = (email: string, token: string, password: string) =>
  postPublic("/api/auth/reset-password", { email, token, password });
