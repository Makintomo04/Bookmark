import { useEffect, useRef, useState } from "react";
import * as Linking from "expo-linking";
import { inAppPath, pathOfLink } from "@bookmark/shared/appPaths";
import { useAuth } from "@/lib/auth";
import { setInvite } from "@/lib/start";

// Remembers a link that opens the app for someone who isn't in yet: the router can only show them the welcome
// screen, so where it led is opened once they are. Each arrival counts once, or a link opened days ago would come
// back the next time they signed out.
export function useLinksBeforeSignIn() {
  const [arrived, setArrived] = useState<{ url: string } | null>(null);
  const seen = useRef<{ url: string } | null>(null);
  const status = useAuth((s) => s.status);
  const inside = useAuth((s) => s.status === "signedIn" && !!s.user?.onboarded);

  useEffect(() => {
    void Linking.getInitialURL().then((url) => { if (url) setArrived((now) => now ?? { url }); });
    const links = Linking.addEventListener("url", ({ url }) => setArrived({ url }));
    return () => links.remove();
  }, []);

  useEffect(() => {
    if (!arrived || status === "loading" || seen.current === arrived) return;
    seen.current = arrived;
    const path = inside ? null : inAppPath(pathOfLink(arrived.url));
    if (path) setInvite(path);
  }, [arrived, status, inside]);
}
